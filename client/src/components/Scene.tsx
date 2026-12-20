// Original hillside illustration whose sky follows the time of day.
const skies = {
  morning: ['#cfe6f5', '#fde8cf', '#ffd98a'],
  afternoon: ['#bfdcf4', '#eaf4fb', '#ffe27a'],
  evening: ['#c9c2ea', '#fbd3bd', '#ff9f6e'],
  night: ['#2b3358', '#586193', '#f4efd8'],
};
export type PartOfDay = keyof typeof skies;

export default function Scene({ part }: { part: PartOfDay }) {
  const [top, bottom, sun] = skies[part];
  const night = part === 'night';
  return (
    <svg className="scene" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient></defs>
      <rect width="1200" height="260" fill="url(#sky)" />
      <circle cx="960" cy="78" r="56" fill={sun} opacity=".25" />
      <circle cx="960" cy="78" r="34" fill={sun} />
      {night
        ? [80, 240, 420, 610, 760, 1100].map((x, i) => <circle key={x} cx={x} cy={24 + (i % 3) * 22} r="2.5" fill="#fff" opacity=".8" />)
        : <g fill="#fff" opacity=".85"><path d="M690 66a22 22 0 0 1 42-9 17 17 0 0 1 24 16h-78a13 13 0 0 1 12-7z" /><path d="M1070 130a18 18 0 0 1 34-7 14 14 0 0 1 20 13h-64a10 10 0 0 1 10-6z" /></g>}
      <path d="M0 190C180 130 330 205 520 175S860 120 1200 180V260H0z" fill={night ? '#3f5a63' : '#b7d6bd'} />
      <path d="M0 225C220 180 400 250 650 218S1010 190 1200 222V260H0z" fill={night ? '#2f4a4a' : '#8dbb99'} />
      {[640, 690, 1040, 1085, 1120].map((x, i) => (
        <path key={x} d={`M${x} ${168 + (i % 2) * 12}l16 40h-32z`} fill={night ? '#22383a' : '#5f9275'} />
      ))}
    </svg>
  );
}
