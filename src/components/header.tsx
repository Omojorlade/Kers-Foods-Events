
"use client";

import Link from "next/link";
import { useState } from "react";
import { useBasket } from "@/hooks/useBasket";

const links = [
  ["Home", "/"],
  ["Food & Pastries", "/shop"],
  ["Catering", "/catering"],
  ["Event Decoration", "/event-decoration"],
  ["Rentals & Hire", "/rentals"],
  ["Gallery", "/gallery"],
  ["About Us", "/about"],
  ["Contact", "/contact"],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const { itemCount } = useBasket();

  return (
    <>
      <div className="utility">
        <span>
          UK-wide services · Delivery & setup available ·
          Owner-managed quotations
        </span>
        <span>WhatsApp: +44 7902 030231</span>
      </div>

      <header className="header container">
        <Link
          href="/"
          className="brand"
          aria-label="KERS Foods and Events home"
        >
          <span className="brand-emblem">K</span>
          <span>
            <strong>KERS</strong>
            <small>FOODS & EVENTS</small>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          className="desktop-nav"
          aria-label="Main navigation"
        >
          {links.map(([label, href]) => (
            <Link key={href} href={href}>
              {label}
            </Link>
          ))}
        </nav>

        {/* Basket link */}
        <Link
          href="/basket"
          aria-label={`Basket with ${itemCount} items`}
          className="relative inline-flex items-center gap-2 rounded-lg border border-[#C8A86B] px-3 py-2 text-sm font-medium text-[#103F32] hover:bg-[#F8F5ED]"
        >
          <span aria-hidden="true">🛒</span>
          <span>Basket</span>

          {itemCount > 0 && (
            <span
              aria-hidden="true"
              className="inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#103F32] px-1 text-xs text-white"
            >
              {itemCount}
            </span>
          )}
        </Link>

        {/* Mobile navigation toggle */}
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"} ☰
        </button>
      </header>

      {/* Mobile navigation */}
      {open && (
        <nav
          id="mobile-navigation"
          className="mobile-nav"
          aria-label="Mobile navigation"
        >
          {links.map(([label, href]) => (
            <Link
              key={href}
              onClick={() => setOpen(false)}
              href={href}
            >
              {label}
            </Link>
          ))}

          <Link
            href="/basket"
            onClick={() => setOpen(false)}
          >
            Basket ({itemCount})
          </Link>
        </nav>
      )}
    </>
  );
}
