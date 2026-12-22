import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Builds a compact list of page numbers (and 'ellipsis' markers) for pagination controls.
 */
const getPageNumbers = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push('ellipsis-start');
  }

  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  if (end < totalPages - 1) {
    pages.push('ellipsis-end');
  }

  pages.push(totalPages);
  return pages;
};

const Pagination = ({
  page = 1,
  totalPages = 1,
  total = 0,
  limit = 10,
  count = 0,
  onPageChange,
  itemLabel = 'items',
}) => {
  if (total <= 0) return null;

  const safePage = Math.max(1, Math.min(page, Math.max(1, totalPages)));
  const startItem = (safePage - 1) * limit + 1;
  const endItem = Math.min(total, count > 0 ? startItem + count - 1 : safePage * limit);
  const pageNumbers = getPageNumbers(safePage, Math.max(1, totalPages));

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 border-t border-borderline bg-surface/50 px-4 py-3 text-xs sm:flex-row"
    >
      <p className="text-slate-400">
        Showing <span className="font-semibold text-slate-200">{startItem}</span>
        –<span className="font-semibold text-slate-200">{endItem}</span> of{' '}
        <span className="font-semibold text-slate-200">{total}</span> {itemLabel}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 rounded-lg border border-borderline bg-elevated px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>

        {pageNumbers.map((entry) =>
          typeof entry === 'string' ? (
            <span key={entry} className="px-1.5 text-slate-500">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === safePage ? 'page' : undefined}
              className={`min-w-[30px] rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                entry === safePage
                  ? 'bg-blue-600/20 text-blue-300 ring-1 ring-blue-500/40'
                  : 'border border-borderline bg-elevated text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Next page"
          className="inline-flex items-center gap-1 rounded-lg border border-borderline bg-elevated px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
};

export default Pagination;
