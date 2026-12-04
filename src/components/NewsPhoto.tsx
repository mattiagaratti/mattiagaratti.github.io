"use client";

import { useRef, useState, type ReactNode } from "react";
import type { image } from "@/lib/assets";
import { Close } from "@/components/icons";

type Props = { full: ReturnType<typeof image>; alt: string; children: ReactNode };

export function NewsPhoto({ full, alt, children }: Props) {
  const link = useRef<HTMLAnchorElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <a
        ref={link}
        href={full.src}
        aria-label={alt ? `View full photo — ${alt}` : "View full photo"}
        aria-haspopup="dialog"
        className="block aspect-[4/3] w-full shrink-0 cursor-zoom-in overflow-hidden rounded-2xl bg-prussian-800 ring-1 ring-prussian-500/25 focus-visible:outline-2 focus-visible:outline-glacier sm:w-44"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !dialog.current?.showModal) return;
          event.preventDefault();
          setModalOpen(true);
          dialog.current.showModal();
        }}
      >
        {children}
      </a>
      <dialog
        ref={dialog}
        aria-label={alt || "Full photo"}
        className="fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 text-white open:grid open:place-items-center backdrop:bg-black/85"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={() => {
          setModalOpen(false);
          link.current?.focus({ preventScroll: true });
        }}
      >
        <button
          type="button" aria-label="Close photo" onClick={() => dialog.current?.close()}
          className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-prussian-850 text-white focus-visible:outline-2 focus-visible:outline-glacier"
        >
          <Close className="size-5" />
        </button>
        {modalOpen && (
          <img {...full} alt={alt} sizes="100vw" className="block h-auto max-h-[calc(100dvh-7rem)] w-auto max-w-[calc(100%-1.5rem)] object-contain" />
        )}
      </dialog>
    </>
  );
}
