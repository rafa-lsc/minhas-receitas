interface BrandLogoProps {
  className?: string;
  withContainer?: boolean;
}

export function BrandLogo({
  className = "w-10 h-10",
  withContainer = false,
}: BrandLogoProps) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden ${
        withContainer ? "bg-tint rounded-[22%]" : ""
      } ${className}`}
      aria-hidden="true"
    >
      <div className="relative size-full">
        <div
          className="absolute inset-[9.96%_13.84%_7.34%_13.99%]"
          style={{ containerType: "size" }}
        >
          <div
            className="absolute inset-[5.11%_0.79%_9.88%_3.01%] flex items-center justify-center"
            style={{ containerType: "size" }}
          >
            <div className="flex-none h-[hypot(-12.5035cqw,87.8566cqh)] rotate-8 w-[hypot(87.4965cqw,12.1434cqh)]">
              <img
                src="/assets/logo-back-cover.svg"
                alt=""
                className="block size-full max-w-none"
              />
            </div>
          </div>

          <div
            className="absolute inset-[4.05%_2.71%_13.85%_5.02%] flex items-center justify-center"
            style={{ containerType: "size" }}
          >
            <div className="flex-none h-[hypot(-12.6057cqw,87.9556cqh)] rotate-8 w-[hypot(87.3943cqw,12.0444cqh)]">
              <img
                src="/assets/logo-pages.svg"
                alt=""
                className="block size-full max-w-none"
              />
            </div>
          </div>

          <div
            className="absolute inset-[74.78%_39.42%_3.47%_45.98%] flex items-center justify-center"
            style={{ containerType: "size" }}
          >
            <div className="flex-none h-[hypot(-22.4725cqw,93.6206cqh)] rotate-8 w-[hypot(77.5275cqw,6.3794cqh)]">
              <img
                src="/assets/logo-ribbon.svg"
                alt=""
                className="block size-full max-w-none"
              />
            </div>
          </div>

          <div
            className="absolute inset-[0%_4.95%_19.75%_3.09%] flex items-center justify-center"
            style={{ containerType: "size" }}
          >
            <div className="flex-none h-[hypot(-12.3223cqw,87.6777cqh)] rotate-8 w-[hypot(87.6777cqw,12.3223cqh)]">
              <img
                src="/assets/logo-front-cover.svg"
                alt=""
                className="block size-full max-w-none"
              />
            </div>
          </div>

          <div
            className="absolute inset-[20.25%_26.22%_37.12%_25.33%] flex items-center justify-center"
            style={{ containerType: "size" }}
          >
            <div className="flex-none h-[hypot(-12.4349cqw,87.7894cqh)] rotate-8 w-[hypot(87.5651cqw,12.2106cqh)]">
              <img
                src="/assets/logo-chef-hat.svg"
                alt=""
                className="block size-full max-w-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
