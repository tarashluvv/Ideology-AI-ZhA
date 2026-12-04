"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/language-provider";

export const LOGO_PATHS = [
  { d: "M54.2643 47.3168C54.6233 50.8831 52.0125 54.058 48.4445 54.4168C44.8764 54.7647 41.6891 52.1661 41.341 48.5998C40.982 45.0335 43.5928 41.8586 47.1609 41.4998C50.7398 41.141 53.9162 43.7505 54.2643 47.3168Z", fill: "#FFA400" },
  { d: "M45.8598 28.7272L38.4517 17.9087L43.5862 5.83984L50.9943 16.6584L45.8598 28.7272Z", fill: "#FFA400" },
  { d: "M35.424 13.9445L30.4527 11.4111L31.0727 2.47363L37.4691 8.74728L35.424 13.9445Z", fill: "#FFA400" },
  { d: "M20.186 24.5596L14.6055 24.8206L10.7111 16.7529L19.381 19.0362L20.186 24.5596Z", fill: "#FFA400" },
  { d: "M0 39.8592L7.44066 44.839L12.1292 41.7946L8.62639 37.4346L0 39.8592Z", fill: "#FFA400" },
  { d: "M56.1036 0L51.067 7.40442L54.0912 12.1015L58.4642 8.63306L56.1036 0Z", fill: "#FFA400" },
  { d: "M70.823 13.933L78.8729 9.99707L76.6429 18.6736L71.1168 19.5108L70.823 13.933Z", fill: "#FFA400" },
  { d: "M84.9813 29.8721L93.9232 30.5571L87.5921 36.9068L82.4141 34.8301L84.9813 29.8721Z", fill: "#FFA400" },
  { d: "M55.6852 30.3048L54.6518 17.2356L65.1274 9.33105L66.15 22.4002L55.6852 30.3048Z", fill: "#FFA400" },
  { d: "M63.502 36.66L69.1912 24.8412L82.2233 23.2646L76.534 35.0835L63.502 36.66Z", fill: "#FFA400" },
  { d: "M67.0651 46.0593L77.9215 38.6875L89.9745 43.863L79.1181 51.2348L67.0651 46.0593Z", fill: "#FFA400" },
  { d: "M25.0876 26.4827L23.5211 13.457L35.3457 19.1544L36.9122 32.1801L25.0876 26.4827Z", fill: "#FFA400" },
  { d: "M17.4185 40.9428L9.52097 30.4614L22.6074 29.4502L30.5049 39.9316L17.4185 40.9428Z", fill: "#FFA400" },
  { d: "M18.0362 57.2757L5.95061 52.1872L16.7526 44.7393L28.8492 49.8386L18.0362 57.2757Z", fill: "#FFA400" },
  { d: "M46.3365 37.4125L40.8103 28.7686L42.0287 38.9564L46.3365 37.4125Z", fill: "#FFA400" },
  { d: "M51.8776 38.0693L51.3446 27.8379L47.374 37.2864L51.8776 38.0693Z", fill: "#FFA400" },
  { d: "M56.4019 41.4486L61.0686 32.3154L52.8991 38.5238L56.4019 41.4486Z", fill: "#FFA400" },
  { d: "M58.6526 46.617L67.2573 41.0283L57.0753 42.3222L58.6526 46.617Z", fill: "#FFA400" },
  { d: "M41.2344 39.5463L32.1838 34.7188L38.232 42.993L41.2344 39.5463Z", fill: "#FFA400" },
  { d: "M36.9155 48.4035L27.5603 44.1848L37.8184 43.9238L36.9155 48.4035Z", fill: "#FFA400" },
  { d: "M48.359 60.8431L33.1622 51.0249L41.3208 67.8017L30.3012 92.3744L48.359 75.391L56.746 92.3744V65.725L63.5014 48.1436L48.359 60.8431Z", fill: "#FFA400" },
];

export function LogoMark({ className, size = 34 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 94 93"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {LOGO_PATHS.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} />
      ))}
    </svg>
  );
}

export function Logo({ className, size = 34 }: { className?: string; size?: number }) {
  return <LogoMark className={className} size={size} />;
}

export function LogoWord({ appName = "ZhanaAI", className }: { appName?: string; className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark size={34} />
      <div className="leading-none">
        <div className="text-[17px] font-bold tracking-tight text-white">{appName}</div>
        <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-gold/90">
          {t("app.subtitle")}
        </div>
      </div>
    </div>
  );
}

export const LOGO_SVG_STRING = `<svg width="94" height="93" viewBox="0 0 94 93" fill="none" xmlns="http://www.w3.org/2000/svg">
${LOGO_PATHS.map((p) => `<path d="${p.d}" fill="${p.fill}"/>`).join("\n")}
</svg>`;
