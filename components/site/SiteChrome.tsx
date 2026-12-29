"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { AccountArea } from "@/components/AccountArea";
import type { SiteConfig } from "@/lib/site-config";

function current(pathname: string, href: string): boolean {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return path === href;
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname() || currentPath || "/";
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <a className="site-brand" href="/">
        {config.brandLogo ? <img src={config.brandLogo} alt="" width={28} height={28} /> : null}
        <span>{config.brandName}</span>
      </a>
      <button
        type="button"
        className="site-nav-toggle"
        aria-expanded={open}
        aria-controls="site-nav"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Close" : "Menu"}
      </button>
      <nav id="site-nav" className="site-nav" data-open={open ? "true" : "false"} aria-label={config.brandName}>
        {config.nav.map((item) => (
          <a key={item.href} href={item.href} aria-current={current(pathname, item.href) ? "page" : undefined} onClick={() => setOpen(false)}>
            {item.label}
          </a>
        ))}
        <span className="site-nav-account">
          <AccountArea layout="list" />
        </span>
      </nav>
      <div className="site-account">
        <AccountArea />
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <footer className="site-footer">
      <div className="site-footer-groups">
        {(config.footerGroups ?? []).map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2>{group.title}</h2>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}><a href={link.href}>{link.label}</a></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      {config.footerNote ? <p className="site-footer-note">{config.footerNote}</p> : null}
    </footer>
  );
}
