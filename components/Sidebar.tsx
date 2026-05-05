import Link from "next/link";
import { SignOutButton } from "./SignOutButton";

const navItems = [
  { href: "/", label: "Přehled" },
  { href: "/imports", label: "Nahrát soubor" },
  { href: "/invoices", label: "Faktury" },
  { href: "/customers", label: "Odběratelé" },
  { href: "/settings", label: "Nastavení" },
];

export function Sidebar() {
  return (
    <aside className="w-56 shrink-0 bg-white border-r border-neutral-200 flex flex-col">
      <div className="px-5 py-6 border-b border-neutral-200">
        <span className="text-2xl font-extrabold text-red-600 tracking-tight">
          alma trans
        </span>
        <p className="text-xs text-neutral-500 mt-1">interní fakturace</p>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="block px-3 py-2 rounded-lg text-sm text-neutral-700 hover:bg-neutral-100"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="px-5 py-4 border-t border-neutral-200">
        <SignOutButton />
      </div>
    </aside>
  );
}
