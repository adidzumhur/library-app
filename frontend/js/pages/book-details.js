/**
 * Book details page, opened as #book-details?id=3
 *   everyone -> book data, rating, reviews
 *   member   -> borrow the book, write a review (both saved in the member's own name by the backend)
 */
Pages["book-details"] = {
  bookId: null,

  init() {
    $("#details-borrow-btn").on("click", () => this.borrow());
    $("#review-form").on("submit", (event) => {
      event.preventDefault();
      this.submitReview();
    });
  },

  load(params) {
    this.bookId = Number(params.id);
    $("#details-content").addClass("d-none");
    $("#details-not-found").addClass("d-none");
    UI.hideError("#review-form-error");
    $("#review-form")[0].reset();

    Api.get(`/books/${this.bookId}`)
      .done((book) => {
        this.render(book);
        this.loadReviews();
      })
      .fail((xhr) => xhr.status === 404 && $("#details-not-found").removeClass("d-none"));
  },

  render(book) {
    $("#details-cover").html(UI.cover(book, "cover-large"));
    $("#details-title").text(book.title);
    $("#details-subtitle").text(`by ${book.author_name}` + (book.category_name ? ` · ${book.category_name}` : ""));
    $("#details-stars").text(UI.stars(book.rating.average));
    $("#details-rating-text").text(book.rating.count > 0
      ? `${book.rating.average} (${book.rating.count} ${book.rating.count === 1 ? "review" : "reviews"})`
      : "No reviews yet");
    $("#details-isbn").text(book.isbn || "-");
    $("#details-year").text(book.publication_year || "-");
    $("#details-copies").text(`${book.available_copies} of ${book.total_copies}`);
    $("#details-description").text(book.description || "");
    $("#details-borrow-btn").prop("disabled", book.available_copies === 0)
      .html(book.available_copies === 0
        ? "All copies are borrowed"
        : '<i class="bi bi-bookmark-plus me-1"></i>Borrow this book');
    $("#details-content").removeClass("d-none");
  },

  loadReviews() {
    Api.get(`/books/${this.bookId}/reviews`).done((reviews) => {
      $("#details-reviews").html(reviews.length === 0
        ? '<p class="text-muted">No reviews yet.</p>'
        : reviews.map((review) => `
          <div class="card mb-2">
            <div class="card-body">
              <div class="d-flex justify-content-between">
                <strong>${UI.escape(review.user_name)}</strong>
                <span class="rating small">${UI.stars(review.rating)}</span>
              </div>
              <p class="small mb-0 mt-1">${UI.escape(review.comment || "")}</p>
              <p class="small text-muted mb-0">${UI.date(review.created_at)}</p>
            </div>
          </div>`).join(""));
    });
  },

  borrow() {
    Api.post("/loans", { book_id: this.bookId })
      .done((loan) => {
        UI.toast(`Book borrowed. Please return it by ${UI.date(loan.due_date)}.`);
        this.load({ id: this.bookId }); // refresh available copies
      })
      .fail((xhr) => xhr.status !== 401 && xhr.status !== 403 && UI.toast(UI.errorMessage(xhr), "danger"));
  },

  submitReview() {
    UI.hideError("#review-form-error");
    const data = UI.formData("#review-form");
    data.book_id = this.bookId;

    Api.post("/reviews", data)
      .done(() => {
        UI.toast("Thank you for your review!");
        this.load({ id: this.bookId });
      })
      .fail((xhr) => UI.showError("#review-form-error", xhr));
  }
};
