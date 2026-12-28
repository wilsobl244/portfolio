import { Nav } from "@/components/classic/Nav";
import { Foot } from "@/components/Foot";
import "./classic.css";

/* The classic portfolio: one scrolling page, plus a page of its own for every case study.
   The village itself is never fetched here. */
export default function ClassicLayout({ children }: LayoutProps<"/classic">) {
  return (
    <div className="classic" id="top">
      <Nav />
      <main>{children}</main>
      <Foot />
    </div>
  );
}
