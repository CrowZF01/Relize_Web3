const HURUF = 'M143.6 347.8H416.8Q466 347.8 494 325Q522 302.2 522 261Q522 219.4 494 196.8Q466 174.2 416.8 174.2H114.4L207.6 75V770H0V20H445.6Q531.2 20 595.5 50.3Q659.8 80.6 695.7 134.4Q731.6 188.2 731.6 261Q731.6 331.8 695.7 385.9Q659.8 440 595.5 470Q531.2 500 445.6 500H143.6ZM255.6 419H488.6L757.2 770H517Z M1176 786.4Q1072.2 786.4 990.7 748.3Q909.2 710.2 862.2 641.7Q815.2 573.2 815.2 482.4Q815.2 392.6 860.3 325.2Q905.4 257.8 984 220Q1062.6 182.2 1161.8 182.2Q1264 182.2 1336.8 226.5Q1409.6 270.8 1448.8 351.7Q1488 432.6 1488 542.6H980.8V419.6H1373.2L1306.4 462.6Q1302.8 419.2 1284.7 388.8Q1266.6 358.4 1237 342.3Q1207.4 326.2 1166.6 326.2Q1121.6 326.2 1089.3 344.1Q1057 362 1039.3 393.6Q1021.6 425.2 1021.6 466.6Q1021.6 520.6 1045.9 558.5Q1070.2 596.4 1117.6 616.4Q1165 636.4 1234 636.4Q1297.2 636.4 1359.8 619.8Q1422.4 603.2 1473.2 572.8V702.8Q1414 742.8 1338.9 764.6Q1263.8 786.4 1176 786.4Z M1560 0H1764.4V770H1560Z M2307 770V628L2701 318.2L2844.4 345.4H2309.8V198.6H2922V340.6L2528.4 650.4L2406.8 623.2H2924V770Z M3348.8 786.4Q3245 786.4 3163.5 748.3Q3082 710.2 3035 641.7Q2988 573.2 2988 482.4Q2988 392.6 3033.1 325.2Q3078.2 257.8 3156.8 220Q3235.4 182.2 3334.6 182.2Q3436.8 182.2 3509.6 226.5Q3582.4 270.8 3621.6 351.7Q3660.8 432.6 3660.8 542.6H3153.6V419.6H3546L3479.2 462.6Q3475.6 419.2 3457.5 388.8Q3439.4 358.4 3409.8 342.3Q3380.2 326.2 3339.4 326.2Q3294.4 326.2 3262.1 344.1Q3229.8 362 3212.1 393.6Q3194.4 425.2 3194.4 466.6Q3194.4 520.6 3218.7 558.5Q3243 596.4 3290.4 616.4Q3337.8 636.4 3406.8 636.4Q3470 636.4 3532.6 619.8Q3595.2 603.2 3646 572.8V702.8Q3586.8 742.8 3511.7 764.6Q3436.6 786.4 3348.8 786.4Z M1836.4 770.0V374.0L2035.7 198.6L2235.0 374.0V770.0H2095.5V575.7H1975.9V770.0Z';

// Logo besar di footer: diterangi matahari dari huruf i, dan pintu rumahnya menyala.
// Selama footernya digulir masuk, mataharinya terbit dan hurufnya menjadi terang (CSS di app/global.css).
export default function LogoSurya() {
  return (
    <svg className="logo-besar" viewBox="0 -210 3661 984" aria-hidden="true">
      <defs>
        <radialGradient id="sinar" gradientUnits="userSpaceOnUse" cx="2036" cy="47" r="2250">
          <stop offset="0" stopColor="#fff" /><stop offset="0.1" stopColor="#fff3c4" /><stop offset="0.24" stopColor="#c9d4ff" /><stop offset="0.55" stopColor="#5a6cc0" /><stop offset="1" stopColor="#222f66" />
        </radialGradient>
        <radialGradient id="pendar"><stop offset="0.2" stopColor="#ffd43b" stopOpacity="0.55" /><stop offset="0.5" stopColor="#ffb93b" stopOpacity="0.16" /><stop offset="1" stopColor="#ffb93b" stopOpacity="0" /></radialGradient>
        <linearGradient id="pintu" x2="0" y2="1"><stop stopColor="#fff0b0" /><stop offset="1" stopColor="#ffae2e" /></linearGradient>
      </defs>
      <circle className="pendar" cx="2036" cy="47" r="620" fill="url(#pendar)" />
      <circle className="surya" cx="2036" cy="47" r="102" fill="#ffd43b" />
      <path className="gelap" d={HURUF} />
      <g className="terang"><path fill="url(#sinar)" d={HURUF} /><path fill="url(#pintu)" d="M1975 575h122v200h-122z" /></g>
    </svg>
  );
}
