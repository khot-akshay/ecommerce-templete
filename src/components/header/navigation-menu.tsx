"use client";

import * as React from "react";
import Link from "next/link";
import { CircleCheckIcon, CircleHelpIcon, CircleIcon } from "lucide-react";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";

// Menu data
const components = [
  {
    title: "Alert Dialog",
    href: "/docs/primitives/alert-dialog",
    description:
      "A modal dialog that interrupts the user with important content and expects a response.",
  },
  {
    title: "Hover Card",
    href: "/docs/primitives/hover-card",
    description:
      "For sighted users to preview content available behind a link.",
  },
  {
    title: "Progress",
    href: "/docs/primitives/progress",
    description:
      "Displays an indicator showing the completion progress of a task.",
  },
  {
    title: "Scroll-area",
    href: "/docs/primitives/scroll-area",
    description: "Visually or semantically separates content.",
  },
  {
    title: "Tabs",
    href: "/docs/primitives/tabs",
    description: "A set of layered sections of content displayed one at a time.",
  },
  {
    title: "Tooltip",
    href: "/docs/primitives/tooltip",
    description: "Displays information when the element is focused or hovered.",
  },
];

export default function NavigationMenuDemo() {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        {/* Home */}
        <NavigationMenuItem className="relative">
          <NavigationMenuTrigger>Home</NavigationMenuTrigger>
          <NavigationMenuContent className="absolute top-full left-0 mt-2 w-96 bg-background border rounded-md shadow-lg p-4">
            <ul className="grid gap-2 md:grid-cols-2">
              <li className="row-span-3">
                <NavigationMenuLink asChild>
                  <Link
                    href="/"
                    className="flex flex-col justify-end rounded-md p-4 no-underline hover:bg-muted"
                  >
                    <div className="mt-2 mb-1 text-lg font-medium">shadcn/ui</div>
                    <p className="text-muted-foreground text-sm leading-tight">
                      Beautifully designed components built with Tailwind CSS.
                    </p>
                  </Link>
                </NavigationMenuLink>
              </li>
              <MenuItem href="/docs" title="Introduction">
                Re-usable components built using Radix UI and Tailwind CSS.
              </MenuItem>
              <MenuItem href="/docs/installation" title="Installation">
                How to install dependencies and structure your app.
              </MenuItem>
              <MenuItem href="/docs/primitives/typography" title="Typography">
                Styles for headings, paragraphs, lists...etc
              </MenuItem>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        {/* Components */}
        <NavigationMenuItem className="relative">
          <NavigationMenuTrigger>Components</NavigationMenuTrigger>
          <NavigationMenuContent className="absolute top-full left-0 mt-2 w-96 bg-background border rounded-md shadow-lg p-4">
            <ul className="grid md:grid-cols-2 gap-2">
              {components.map((comp) => (
                <MenuItem key={comp.title} href={comp.href} title={comp.title}>
                  {comp.description}
                </MenuItem>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        {/* Docs */}
        <NavigationMenuItem>
          <NavigationMenuLink asChild className={navigationMenuTriggerStyle()}>
            <Link href="/docs">Docs</Link>
          </NavigationMenuLink>
        </NavigationMenuItem>

        {/* Simple List */}
        <NavigationMenuItem className="relative">
          <NavigationMenuTrigger>List</NavigationMenuTrigger>
          <NavigationMenuContent className="absolute top-full left-0 mt-2 w-72 bg-background border rounded-md shadow-lg p-4">
            <ul className="grid gap-4">
              <li>
                <NavigationMenuLink asChild>
                  <Link href="#">
                    <div className="font-medium">Components</div>
                    <div className="text-muted-foreground">
                      Browse all components in the library.
                    </div>
                  </Link>
                </NavigationMenuLink>
                <NavigationMenuLink asChild>
                  <Link href="#">
                    <div className="font-medium">Documentation</div>
                    <div className="text-muted-foreground">
                      Learn how to use the library.
                    </div>
                  </Link>
                </NavigationMenuLink>
                <NavigationMenuLink asChild>
                  <Link href="#">
                    <div className="font-medium">Blog</div>
                    <div className="text-muted-foreground">
                      Read our latest blog posts.
                    </div>
                  </Link>
                </NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>

        {/* With Icons */}
        <NavigationMenuItem className="relative">
          <NavigationMenuTrigger>With Icon</NavigationMenuTrigger>
          <NavigationMenuContent className="absolute top-full left-0 mt-2 w-72 bg-background border rounded-md shadow-lg p-4">
            <ul className="grid gap-4">
              <li>
                <NavigationMenuLink asChild>
                  <Link href="#" className="flex items-center gap-2">
                    <CircleHelpIcon /> Backlog
                  </Link>
                </NavigationMenuLink>
                <NavigationMenuLink asChild>
                  <Link href="#" className="flex items-center gap-2">
                    <CircleIcon /> To Do
                  </Link>
                </NavigationMenuLink>
                <NavigationMenuLink asChild>
                  <Link href="#" className="flex items-center gap-2">
                    <CircleCheckIcon /> Done
                  </Link>
                </NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

// Reusable MenuItem inside content
function MenuItem({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
  return (
    <li>
      <NavigationMenuLink asChild>
        <Link href={href}>
          <div className="text-sm font-medium">{title}</div>
          <p className="text-muted-foreground text-sm line-clamp-2">{children}</p>
        </Link>
      </NavigationMenuLink>
    </li>
  );
}
