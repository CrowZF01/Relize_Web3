// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// Penggalangan dana yang dicairkan dalam 3 tahap: 20%, 30%, lalu 50%.
/// Setelah tiap tahap cair, penyelenggara mengirim bukti (foto, video, nota) sebelum tahap berikutnya terbuka.
/// Penyumbang yang tidak puas dengan buktinya mengambil sendiri sisa uangnya. Tidak ada voting dan tidak ada admin.
/// Kalau lebih dari separuh sumbangannya sudah keluar, proyeknya berhenti dan sisa uangnya tidak bisa dicairkan lagi.
contract RelizeV3 {
    struct Kampanye {
        address penyelenggara;
        uint64 batasWaktu;
        uint8 tahap;         // berapa tahap yang sudah cair: 0 sampai 3
        uint64 waktuCair;    // kapan tahap terakhir cair
        uint64 waktuBukti;   // kapan bukti tahap terakhir dikirim, 0 kalau belum
        bool dibatalkan;     // penyelenggara menghentikan proyeknya
        uint256 target;
        uint256 terkumpul;   // total yang pernah masuk, untuk menilai target
        uint256 masihIkut;   // total sumbangan dari penyumbang yang belum keluar
        uint256 saldo;       // uang kampanye ini yang masih ada di kontrak
        bytes32 sidikCerita; // sidik jari judul dan cerita, untuk mengecek apakah diubah
    }

    // Waktu untuk mencairkan tahap 1, dihitung sejak batas waktu kampanye
    uint256 public constant MASA_CAIR = 30 days;
    // Waktu untuk mengirim bukti, dihitung sejak tahapnya cair
    uint256 public constant BATAS_BUKTI = 60 days;
    // Waktu bagi penyumbang untuk melihat bukti sebelum tahap berikutnya terbuka. Diisi saat deploy, lalu tetap.
    uint256 public immutable masaTinjau;

    Kampanye[] public kampanye;

    // nomor kampanye => alamat penyumbang => jumlahnya
    mapping(uint256 => mapping(address => uint256)) public sumbangan;
    // nomor kampanye => tahap (1 sampai 3) => sidik jari buktinya
    mapping(uint256 => mapping(uint256 => bytes32)) public bukti;

    // Pengumuman ke luar blockchain. Website membacanya untuk jejak donasi.
    event KampanyeDibuat(uint256 indexed id, address indexed penyelenggara, uint256 target, uint256 batasWaktu);
    event DonasiMasuk(uint256 indexed id, address indexed penyumbang, uint256 jumlah);
    event DanaCair(uint256 indexed id, uint256 tahap, uint256 jumlah);
    event BuktiDikirim(uint256 indexed id, uint256 tahap, bytes32 sidik);
    event KampanyeDibatalkan(uint256 indexed id, uint256 tahap);
    event DanaKembali(uint256 indexed id, address indexed penyumbang, uint256 jumlah);

    constructor(uint256 masaTinjau_) {
        require(masaTinjau_ >= 10 minutes && masaTinjau_ <= 30 days, "Review time is out of range");
        masaTinjau = masaTinjau_;
    }

    function buatKampanye(uint256 target, uint256 batasWaktu, bytes32 sidikCerita) external returns (uint256 id) {
        require(target > 0, "Goal must be above zero");
        require(batasWaktu > block.timestamp, "End date is in the past");
        require(batasWaktu <= block.timestamp + 90 days, "End date is over 90 days away");

        id = kampanye.length;
        Kampanye storage k = kampanye.push();
        k.penyelenggara = msg.sender;
        k.batasWaktu = uint64(batasWaktu);
        k.target = target;
        k.sidikCerita = sidikCerita;
        emit KampanyeDibuat(id, msg.sender, target, batasWaktu);
    }

    /// Donasi ditutup saat batas waktunya lewat, atau saat tahap 1 dicairkan
    function donasi(uint256 id) external payable {
        Kampanye storage k = kampanye[id];
        require(block.timestamp < k.batasWaktu && k.tahap == 0 && !k.dibatalkan, "This project is closed for gifts");
        require(msg.value > 0, "Gift amount is zero");

        sumbangan[id][msg.sender] += msg.value;
        k.terkumpul += msg.value;
        k.masihIkut += msg.value;
        k.saldo += msg.value;
        emit DonasiMasuk(id, msg.sender, msg.value);
    }

    /// Penyelenggara mengambil satu tahap. Tahap 2 dan 3 menunggu bukti dan masa tinjau.
    function cairkan(uint256 id) external {
        Kampanye storage k = kampanye[id];

        // Periksa
        require(msg.sender == k.penyelenggara, "Not the organiser");
        require(!k.dibatalkan, "Project was cancelled");
        require(k.terkumpul >= k.target, "Goal not reached yet");
        require(k.tahap < 3, "All stages are paid");
        require(!berhenti(id), "Too many donors left");
        if (k.tahap == 0) {
            require(block.timestamp < k.batasWaktu + MASA_CAIR, "Withdrawal period is over");
        } else {
            require(k.waktuBukti > 0, "Send proof first");
            require(block.timestamp >= k.waktuBukti + masaTinjau, "Donors are still reviewing");
        }

        // Tahap terakhir mengambil semua sisanya, termasuk sisa pembulatan
        uint256 jumlah = k.tahap == 2 ? k.saldo : (k.masihIkut * porsi(k.tahap + 1)) / 100;
        require(jumlah > 0, "Nothing left to withdraw");

        // Catat
        k.tahap += 1;
        k.waktuCair = uint64(block.timestamp);
        k.waktuBukti = 0;
        k.saldo -= jumlah;
        emit DanaCair(id, k.tahap, jumlah);

        // Kirim
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        require(ok, "Transfer failed");
    }

    /// Penyelenggara mencatat sidik jari bukti untuk tahap yang terakhir cair. Setelah dicatat, tidak bisa diganti.
    function kirimBukti(uint256 id, bytes32 sidik) external {
        Kampanye storage k = kampanye[id];
        require(msg.sender == k.penyelenggara, "Not the organiser");
        require(k.tahap > 0, "No stage is paid yet");
        require(sidik != 0, "Proof is empty");
        require(k.waktuBukti == 0, "Proof already sent");

        bukti[id][k.tahap] = sidik;
        k.waktuBukti = uint64(block.timestamp);
        emit BuktiDikirim(id, k.tahap, sidik);
    }

    /// Penyelenggara menghentikan proyeknya. Uang yang belum cair langsung bisa diambil penyumbang, dan ini tidak bisa dibatalkan lagi.
    function batalkan(uint256 id) external {
        Kampanye storage k = kampanye[id];
        require(msg.sender == k.penyelenggara, "Not the organiser");
        require(k.tahap < 3, "All stages are paid");
        require(!k.dibatalkan, "Project was cancelled");

        k.dibatalkan = true;
        emit KampanyeDibatalkan(id, k.tahap);
    }

    /// Penyumbang keluar dan membawa sisa uangnya yang belum cair
    function mintaKembali(uint256 id) external {
        // Periksa
        require(bolehKeluar(id), "You cannot take it back now");
        uint256 jumlah = sisaHak(id, msg.sender);
        require(jumlah > 0, "No gift to take back");

        // Catat
        Kampanye storage k = kampanye[id];
        k.masihIkut -= sumbangan[id][msg.sender];
        k.saldo -= jumlah;
        sumbangan[id][msg.sender] = 0;
        emit DanaKembali(id, msg.sender, jumlah);

        // Kirim
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        require(ok, "Transfer failed");
    }

    /// Proyek berhenti kalau yang masih ikut kurang dari separuh yang terkumpul. Tepat separuh masih lanjut.
    /// Donasi sudah ditutup saat ini bisa terjadi, jadi proyek yang berhenti tidak bisa jalan lagi.
    function berhenti(uint256 id) public view returns (bool) {
        return kampanye[id].masihIkut * 2 < kampanye[id].terkumpul;
    }

    /// Kapan penyumbang boleh mengambil sisa uangnya
    function bolehKeluar(uint256 id) public view returns (bool) {
        Kampanye storage k = kampanye[id];
        if (k.dibatalkan) return true;
        if (k.tahap == 0) {
            // Target gagal, atau tercapai tapi tahap 1 tidak pernah dicairkan
            return block.timestamp >= k.batasWaktu && (k.terkumpul < k.target || block.timestamp >= k.batasWaktu + MASA_CAIR);
        }
        // Buktinya sudah bisa dilihat, atau tidak pernah datang sampai batasnya lewat
        return k.tahap < 3 && (k.waktuBukti > 0 || block.timestamp >= k.waktuCair + BATAS_BUKTI);
    }

    /// Sisa uang seorang penyumbang yang belum cair: 100%, 80%, 50%, lalu 0%
    function sisaHak(uint256 id, address penyumbang) public view returns (uint256) {
        uint256 sisa = 100;
        for (uint256 t = 1; t <= kampanye[id].tahap; t++) sisa -= porsi(t);
        return (sumbangan[id][penyumbang] * sisa) / 100;
    }

    /// Bagian tiap tahap, dalam persen
    function porsi(uint256 tahap) public pure returns (uint256) {
        return tahap == 1 ? 20 : tahap == 2 ? 30 : 50;
    }

    function jumlahKampanye() external view returns (uint256) {
        return kampanye.length;
    }
}
