import { useMemo, useState } from 'react';
import {
  acceptAnalyticsConsent,
  getAnalyticsConsent,
  rejectAnalyticsConsent,
} from '../../services/analytics/posthogClient';
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalHeader,
  ModalTitle,
} from '../design-system/Modal';

/**
 * First-run analytics consent. Rendered as a compact top card so it never
 * covers the setup "Start Game" CTA (unlike a fixed bottom overlay).
 */
export function ConsentBanner() {
  const initialConsent = useMemo(() => getAnalyticsConsent(), []);
  const [consent, setConsent] = useState(initialConsent);
  const [detailsOpen, setDetailsOpen] = useState(false);

  if (consent !== 'pending') return null;

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex justify-center p-2 sm:p-3">
        <div className="pointer-events-auto w-full max-w-lg rounded-xl border border-white/15 bg-gray-900/95 p-3 shadow-xl shadow-black/40 backdrop-blur sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm text-gray-200">
                We collect anonymous usage data to help us improve the game.
              </p>
              <button
                type="button"
                className="mt-1.5 text-[11px] sm:text-xs text-gray-300 hover:text-white underline underline-offset-2"
                onClick={() => setDetailsOpen(true)}
              >
                Learn more
              </button>
            </div>

            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                className="rounded-md px-3 py-2 text-xs sm:text-sm font-semibold bg-gray-700 text-white hover:bg-gray-600 min-h-[44px]"
                onClick={() => {
                  rejectAnalyticsConsent();
                  setConsent('rejected');
                }}
              >
                Reject
              </button>
              <button
                type="button"
                className="rounded-md px-3 py-2 text-xs sm:text-sm font-semibold bg-amber-600 text-white hover:bg-amber-500 min-h-[44px]"
                onClick={() => {
                  acceptAnalyticsConsent();
                  setConsent('accepted');
                }}
              >
                Accept
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal open={detailsOpen} onOpenChange={setDetailsOpen}>
        <ModalContent className="lg:max-w-2xl max-w-sm max-h-[85vh] overflow-y-auto rounded-xl">
          <ModalHeader>
            <ModalTitle
              className="text-2xl font-bold text-white"
              style={{ fontFamily: "'Press Gutenberg', Georgia, serif" }}
            >
              Analytics Consent
            </ModalTitle>
          </ModalHeader>

          <div className="space-y-3 text-xs sm:text-sm text-gray-200">
            <p>
              We collect anonymous usage data, approximate IP-based location, and device/browser
              information.
            </p>
            <p>We do not collect personal information or precise GPS location.</p>
            <p className="text-gray-400">
              Accept to enable analytics, or reject to keep analytics disabled.
            </p>

            <div className="flex justify-end">
              <ModalClose asChild>
                <button
                  type="button"
                  className="rounded-md px-3 py-2 text-xs sm:text-sm font-semibold bg-gray-800 text-white hover:bg-gray-700"
                >
                  Close
                </button>
              </ModalClose>
            </div>
          </div>
        </ModalContent>
      </Modal>
    </>
  );
}
