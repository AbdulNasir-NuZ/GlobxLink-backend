import Image from "next/image";

type BrandLogoProps = {
  alt?: string;
  className?: string;
  height: number;
  priority?: boolean;
  width: number;
};

export default function BrandLogo({
  alt = "GlobxLink",
  className,
  height,
  priority = false,
  width,
}: BrandLogoProps) {
  return (
    <span className={["brand-mark", className].filter(Boolean).join(" ")}>
      <Image
        alt={alt}
        className="brand-mark-light"
        height={height}
        priority={priority}
        src="/logo/colored-svg.svg"
        width={width}
      />
      <Image
        alt={alt}
        className="brand-mark-dark"
        height={height}
        priority={priority}
        src="/logo/white-png.png"
        width={width}
      />
    </span>
  );
}
