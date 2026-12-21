/**
 * Authors page.
 *   everyone -> list and search (?search=)
 *   admin    -> add, edit, delete
 */
Pages.authors = {
  authors: [],
  searchTimer: null,

  init() {
    $("#authors-search").on("input", () => {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => this.load(), 300);
    });
    $("#authors-add-btn").on("click", () => this.openForm(null));
    $("#authors-table").on("click", ".author-edit-btn", (event) => {
      const id = Number($(event.currentTarget).data("id"));
      this.openForm(this.authors.find((a) => a.id === id));
    });
    $("#authors-table").on("click", ".author-delete-btn", (event) => {
      this.deleteAuthor(Number($(event.currentTarget).data("id")));
    });
    $("#author-form").on("submit", (event) => {
      event.preventDefault();
      this.save();
    });
  },

  load() {
    const search = $("#authors-search").val().trim();
    Api.get("/authors" + (search ? "?search=" + encodeURIComponent(search) : "")).done((authors) => {
      this.authors = authors;
      this.render();
    });
  },

  render() {
    const isAdmin = Auth.isAdmin();
    if (this.authors.length === 0) {
      $("#authors-table").html(UI.emptyRow(5, "No authors found."));
      return;
    }
    $("#authors-table").html(this.authors.map((author) => `
      <tr>
        <td>${UI.escape(author.first_name)} ${UI.escape(author.last_name)}</td>
        <td>${UI.escape(author.nationality || "-")}</td>
        <td>${author.birth_year || "-"}</td>
        <td>${author.book_count ?? "-"}</td>
        ${isAdmin ? `
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-secondary author-edit-btn" data-id="${author.id}" aria-label="Edit"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger author-delete-btn" data-id="${author.id}" aria-label="Delete"><i class="bi bi-trash"></i></button>
        </td>` : ""}
      </tr>`).join(""));
  },

  openForm(author) {
    UI.hideError("#author-form-error");
    $("#author-form")[0].reset();
    $("#author-id").val(author ? author.id : "");
    $("#authorModalLabel").text(author ? "Edit author" : "Add author");
    if (author) {
      $("#author-first").val(author.first_name);
      $("#author-last").val(author.last_name);
      $("#author-nationality").val(author.nationality);
      $("#author-birth").val(author.birth_year);
      $("#author-bio").val(author.biography);
    }
    bootstrap.Modal.getOrCreateInstance("#authorModal").show();
  },

  save() {
    UI.hideError("#author-form-error");
    const id = $("#author-id").val();
    const data = UI.formData("#author-form");

    (id ? Api.put(`/authors/${id}`, data) : Api.post("/authors", data))
      .done(() => {
        bootstrap.Modal.getInstance("#authorModal").hide();
        UI.toast(id ? "Author updated." : "Author added.");
        this.load();
      })
      .fail((xhr) => UI.showError("#author-form-error", xhr));
  },

  deleteAuthor(id) {
    const author = this.authors.find((a) => a.id === id);
    if (!confirm(`Delete ${author.first_name} ${author.last_name}?`)) {
      return;
    }
    Api.delete(`/authors/${id}`)
      .done(() => {
        UI.toast("Author deleted.");
        this.load();
      })
      .fail((xhr) => xhr.status !== 403 && UI.toast(UI.errorMessage(xhr), "danger"));
  }
};
