import { Link } from "react-router-dom";
import { Building2, Menu } from "lucide-react";

function Navbar() {
  return (
    <header className="fixed left-0 top-0 z-50 w-full border-b border-slate-800/80 bg-[#0B0F14]/85 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <a href="#home" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-black">
            <Building2 size={23} />
          </div>

          <span className="text-xl font-extrabold text-white">
            Site<span className="text-amber-500">Vision</span>
          </span>
        </a>

        <div className="hidden items-center gap-8 md:flex">
          <a
            href="#home"
            className="text-sm font-medium text-slate-300 transition hover:text-amber-400"
          >
            Home
          </a>

          <a
            href="#about"
            className="text-sm font-medium text-slate-300 transition hover:text-amber-400"
          >
            About Us
          </a>

          <a
            href="#contact"
            className="text-sm font-medium text-slate-300 transition hover:text-amber-400"
          >
            Contact Us
          </a>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/signup"
            className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-amber-400"
          >
            Login / Register
          </Link>
        </div>

        <button className="rounded-xl border border-slate-700 p-2 text-slate-200 md:hidden">
          <Menu size={22} />
        </button>
      </nav>
    </header>
  );
}

export default Navbar;
