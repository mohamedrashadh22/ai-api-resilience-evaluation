function PaginationControls({
  currentPage,
  totalPages,
  totalItems,
  pageSize = 10,
  onPageChange,
}) {
  if (totalItems <= pageSize) {
    return (
      <div className="table-summary">
        Showing {totalItems} {totalItems === 1 ? 'record' : 'records'}
      </div>
    );
  }

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="pagination-controls" aria-label="Table pagination">
      <span className="pagination-summary">
        Showing {startItem}–{endItem} of {totalItems}
      </span>

      <div className="pagination-actions">
        <button
          type="button"
          className="pagination-button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
        >
          Previous
        </button>
        <span className="pagination-page">
          Page {currentPage} of {totalPages}
        </span>
        <button
          type="button"
          className="pagination-button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default PaginationControls;
