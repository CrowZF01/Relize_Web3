// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// Penggalangan dana untuk banyak kampanye dalam satu kontrak.
/// Target tercapai: penyelenggara mencairkan. Target gagal: penyumbang mengambil kembali uangnya.
/// Target tercapai tapi tidak dicairkan 30 hari setelah batas waktu: penyumbang juga mengambil kembali.
/// Tidak ada admin, dan target serta batas waktu tidak bisa diubah setelah kampanye dibuat.
contract Relize {
    struct Kampanye {
        address penyelenggara;
        uint256 target;
        uint256 batasWaktu;
        uint256 terkumpul;   // total yang pernah masuk, untuk menilai target
        uint256 saldo;       // uang kampanye ini yang masih ada di kontrak
        bytes32 sidikCerita; // sidik jari judul dan cerita, untuk mengecek apakah diubah
        bool pernahCair;     // penyelenggara sudah pernah mencairkan
    }

    // Waktu untuk mencairkan, dihitung sejak batas waktu kampanye
    uint256 public constant MASA_CAIR = 30 days;

    Kampanye[] public kampanye;

    // nomor kampanye => alamat penyumbang => jumlahnya
    mapping(uint256 => mapping(address => uint256)) public sumbangan;

    // Pengumuman ke luar blockchain. Website membacanya untuk jejak donasi.
    event KampanyeDibuat(uint256 indexed id, address indexed penyelenggara, uint256 target, uint256 batasWaktu);
    event DonasiMasuk(uint256 indexed id, address indexed penyumbang, uint256 jumlah);
    event DanaCair(uint256 indexed id, uint256 jumlah);
    event DanaKembali(uint256 indexed id, address indexed penyumbang, uint256 jumlah);

    function buatKampanye(uint256 target, uint256 batasWaktu, bytes32 sidikCerita) external returns (uint256 id) {
        require(target > 0, "Goal must be above zero");
        require(batasWaktu > block.timestamp, "End date is in the past");
        require(batasWaktu <= block.timestamp + 365 days, "End date is over 1 year away");

        id = kampanye.length;
        kampanye.push(Kampanye(msg.sender, target, batasWaktu, 0, 0, sidikCerita, false));
        emit KampanyeDibuat(id, msg.sender, target, batasWaktu);
    }

    function donasi(uint256 id) external payable {
        Kampanye storage k = kampanye[id];
        require(block.timestamp < k.batasWaktu, "This project has ended");
        require(msg.value > 0, "Gift amount is zero");

        sumbangan[id][msg.sender] += msg.value;
        k.terkumpul += msg.value;
        k.saldo += msg.value;
        emit DonasiMasuk(id, msg.sender, msg.value);
    }

    /// Penyelenggara mengambil, hanya kalau target tercapai
    function cairkan(uint256 id) external {
        Kampanye storage k = kampanye[id];

        // Periksa
        require(msg.sender == k.penyelenggara, "Not the organiser");
        require(k.terkumpul >= k.target, "Goal not reached yet");
        require(!masaCairHabis(id), "Withdrawal period is over");
        uint256 jumlah = k.saldo;
        require(jumlah > 0, "Nothing left to withdraw");

        // Catat
        k.saldo = 0;
        k.pernahCair = true;
        emit DanaCair(id, jumlah);

        // Kirim
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        require(ok, "Transfer failed");
    }

    /// Penyumbang mengambil kembali, kalau target gagal atau dananya tidak pernah dicairkan
    function mintaKembali(uint256 id) external {
        Kampanye storage k = kampanye[id];

        // Periksa
        require(block.timestamp >= k.batasWaktu, "Project has not ended yet");
        require(k.terkumpul < k.target || masaCairHabis(id), "Goal was reached");
        uint256 jumlah = sumbangan[id][msg.sender];
        require(jumlah > 0, "No gift to take back");

        // Catat
        sumbangan[id][msg.sender] = 0;
        k.saldo -= jumlah;
        emit DanaKembali(id, msg.sender, jumlah);

        // Kirim
        (bool ok, ) = msg.sender.call{value: jumlah}("");
        require(ok, "Transfer failed");
    }

    /// Target tercapai, tetapi penyelenggara tidak pernah mencairkan sampai masanya habis.
    /// Sejak saat itu dananya milik penyumbang lagi, dan penyelenggara tidak bisa mencairkannya.
    function masaCairHabis(uint256 id) public view returns (bool) {
        Kampanye storage k = kampanye[id];
        return k.terkumpul >= k.target && !k.pernahCair && block.timestamp >= k.batasWaktu + MASA_CAIR;
    }

    function jumlahKampanye() external view returns (uint256) {
        return kampanye.length;
    }
}
