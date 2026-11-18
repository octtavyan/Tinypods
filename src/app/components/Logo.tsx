import svgPaths from "../imports/svg-sk9fwd17qf";

export function Logo({ className = "", width = 232, height = 92, dark = false }: { className?: string; width?: number; height?: number; dark?: boolean }) {
  const textFill = dark ? "#202321" : "white";
  return (
    <div className={`relative ${className}`} style={{ width: `${width}px`, height: `${height}px` }}>
      {/* Main Logo Text */}
      <div className="absolute h-[48.44%] left-[10.49%] top-[51.62%] w-[89.51%]">
        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 209 45">
          <g>
            <path d={svgPaths.p3c12b500} fill={textFill} />
            <path d={svgPaths.p2cc99d00} fill={textFill} />
            <path d={svgPaths.p2f5a100} fill={textFill} />
            <path d={svgPaths.p1caafb00} fill={textFill} />
            <path d={svgPaths.p1decea80} fill={textFill} />
            <path d={svgPaths.p3d016c80} fill={textFill} />
            <path d={svgPaths.p174eab00} fill={textFill} />
            <path d={svgPaths.p37354d00} fill={textFill} />
          </g>
        </svg>
      </div>
      {/* Logo Icon */}
      <div className="absolute h-[80.63%] left-0 top-0 w-[30.19%]">
        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 71 75">
          <g>
            <path d={svgPaths.p22734bf0} fill="#FE4747" />
            <path d={svgPaths.p35883800} fill="#FE4747" />
            <path d={svgPaths.p2c3d0800} fill="#FE4747" />
          </g>
        </svg>
      </div>
    </div>
  );
}
