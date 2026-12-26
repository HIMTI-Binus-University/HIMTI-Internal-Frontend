import { forwardRef } from "react";

import "./front-door.css";

/** The HIMTI cube, traced from /logo-himti.png on the same 2048-unit canvas. */
const cube =
  "M1014 33 175 459 163 469 159 480 149 1566 160 1580 1000 2011 1020 2014 1878 1587 1890 1577 1894 1474 1898 485 1893 477 1074 57 1030 35ZM1563 1441 1796 1562 1564 1679ZM479 1681 261 1569 249 1559 478 1440ZM1018 1165 1029 1166 1128 1220 1138 1232 1144 1746 1286 1821 1208 1865 1023 1956 762 1823 771 1814 903 1743 906 1234 914 1220ZM908 1107 954 1129 955 1133 909 1158ZM1138 1157 1068 1119 1134 1089 1139 1100ZM216 755 472 883 482 892 484 1057 481 1376 213 1512 212 756ZM1505 708 1507 1700 1492 1717 1382 1772 1378 776 1389 765ZM216 544 967 922 995 940 995 1082 989 1084 666 920 665 1775 551 1719 540 1706 537 858 529 850 219 696 209 682 211 558ZM1833 542 1837 781 1835 1514 1566 1380 1560 1365 1561 681 1585 662ZM1054 116 1695 436 1802 494 1540 630 1531 630 1362 539 1333 543 1146 641 1141 783 1136 784 1055 743 1048 729ZM993 115 991 709 416 412 417 405 964 125Z";
/** The opening between the letters, which reads as a doorway and its floor. */
const doorway =
  "M1023 1156 1148 1222 1154 1740 1298 1821 1023 1966 750 1823 893 1740 898 1222Z";

interface HimtiDoorProps extends React.SVGProps<SVGSVGElement> {
  /** Whether the doorway is lit. Leave out to show no light. */
  light?: "closed" | "open";
}

/** Decorative HIMTI cube whose doorway can light up. */
const HimtiDoor = forwardRef<SVGSVGElement, HimtiDoorProps>(
  ({ light, ...props }, ref) => (
    <svg ref={ref} viewBox="0 0 2048 2048" aria-hidden="true" {...props}>
      {light && (
        <g className="door-light" data-light={light}>
          <path d="M750 1823 1023 1966 1298 1821 3000 2708V3400H-950V2708Z" className="door-beam" />
          <path d={doorway} className="fill-background" />
        </g>
      )}
      <path d={cube} fillRule="evenodd" className="fill-brand-primary-1" />
      <path d="M890 1000H1156V1170H890Z" className="door-notches fill-brand-primary-1" />
    </svg>
  ),
);
HimtiDoor.displayName = "HimtiDoor";

export default HimtiDoor;
