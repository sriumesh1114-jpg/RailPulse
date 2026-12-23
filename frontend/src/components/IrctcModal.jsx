import React from 'react'
import { ExternalLink, Info, X } from 'lucide-react'
import { IRCTC_PNR_URL } from '../data/constants'

export default function IrctcModal({ open, onClose }) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm dark:bg-slate-950/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="irctc-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-md rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-black bg-black text-white dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300">
              <Info className="h-4 w-4" />
            </span>
            <div>
              <h3
                id="irctc-modal-title"
                className="text-base font-bold text-black dark:text-white"
              >
                Official IRCTC PNR Enquiry
              </h3>
              <p className="text-[11px] text-neutral-600 dark:text-slate-400">
                External Indian Railways portal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-black transition hover:bg-neutral-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-neutral-800 dark:text-slate-300">
          RailPulse uses synthetic data strictly for planning demos. To verify a real 10-digit
          PNR booking status, open the official Indian Railways / IRCTC enquiry portal in a new
          tab.
        </p>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-black bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-neutral-100 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Cancel
          </button>
          <a
            href={IRCTC_PNR_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 dark:bg-gradient-to-r dark:from-blue-500 dark:to-indigo-500 dark:hover:brightness-110"
          >
            Open IRCTC Portal
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
}
