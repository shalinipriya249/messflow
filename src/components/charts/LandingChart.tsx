export default function LandingChart() {
  return <svg viewBox="0 0 640 220" role="img" aria-label="Illustrative dining hall occupancy trend">
    <defs>
      <linearGradient id="landingFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F472B6" stopOpacity=".26" />
        <stop offset="95%" stopColor="#F472B6" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d="M0 173 C48 168 58 141 104 146 S162 159 210 120 S272 93 316 105 S369 139 418 102 S474 54 526 76 S585 104 640 38 V220 H0Z" fill="url(#landingFill)" />
    <path d="M0 173 C48 168 58 141 104 146 S162 159 210 120 S272 93 316 105 S369 139 418 102 S474 54 526 76 S585 104 640 38" fill="none" stroke="#C084FC" strokeWidth="4" strokeLinecap="round" />
    <path d="M0 182 H640 M0 132 H640 M0 82 H640 M0 32 H640" stroke="#eee9f5" strokeDasharray="4 7" />
  </svg>
}
