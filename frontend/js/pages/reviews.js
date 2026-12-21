/**
 * Reviews page.
 *   everyone -> all reviews
 *   admin    -> edit (rating, comment) and delete
 * Members write reviews on the Book details page.
 */
Pages.reviews = {
  reviews: [],

  init() {
    $("#reviews-table").on("click", ".review-edit-btn", (event) => this.openForm(Number($(event.currentTarget).data("id"))));
    $("#reviews-table").on("click", ".review-delete-btn", (event) => this.deleteReview(Number($(event.currentTarget).data("id"))));
    $("#review-edit-form").on("submit", (event) => {
      event.preventDefault();
      this.save();
    });
  },

  load() {
    Api.get("/reviews").done((reviews) => {
      this.reviews = reviews;
      this.render();
    });
  },

  render() {
    const isAdmin = Auth.isAdmin();
    if (this.reviews.length === 0) {
      $("#reviews-table").html(UI.emptyRow(6, "No reviews yet."));
      return;
    }
    $("#reviews-table").html(this.reviews.map((review) => `
      <tr>
        <td><a href="#book-details?id=${review.book_id}">${UI.escape(review.book_title)}</a></td>
        <td>${UI.escape(review.user_name)}</td>
        <td class="rating text-nowrap">${UI.stars(review.rating)}</td>
        <td>${UI.escape(review.comment || "")}</td>
        <td>${UI.date(review.created_at)}</td>
        ${isAdmin ? `
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-secondary review-edit-btn" data-id="${review.id}" aria-label="Edit"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger review-delete-btn" data-id="${review.id}" aria-label="Delete"><i class="bi bi-trash"></i></button>
        </td>` : ""}
      </tr>`).join(""));
  },

  openForm(id) {
    const review = this.reviews.find((r) => r.id === id);
    UI.hideError("#review-edit-error");
    $("#edit-review-id").val(id);
    $("#edit-review-rating").val(String(review.rating));
    $("#edit-review-comment").val(review.comment);
    bootstrap.Modal.getOrCreateInstance("#reviewModal").show();
  },

  save() {
    UI.hideError("#review-edit-error");
    const id = $("#edit-review-id").val();
    Api.put(`/reviews/${id}`, UI.formData("#review-edit-form"))
      .done(() => {
        bootstrap.Modal.getInstance("#reviewModal").hide();
        UI.toast("Review updated.");
        this.load();
      })
      .fail((xhr) => UI.showError("#review-edit-error", xhr));
  },

  deleteReview(id) {
    if (!confirm("Delete this review?")) {
      return;
    }
    Api.delete(`/reviews/${id}`)
      .done(() => {
        UI.toast("Review deleted.");
        this.load();
      })
      .fail((xhr) => xhr.status !== 403 && UI.toast(UI.errorMessage(xhr), "danger"));
  }
};
