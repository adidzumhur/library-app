/**
 * Books page.
 *   everyone -> list, search (?search=), category filter (?category_id=), availability filter
 *   admin    -> add, edit, delete, import by ISBN (Open Library external API)
 */
Pages.books = {
  books: [],       // the books currently shown (used to fill the edit form)
  categories: [],
  searchTimer: null,

  init() {
    $("#books-search").on("input", () => {
      // Wait until the user stops typing, so not every key press sends a request
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => this.loadBooks(), 300);
    });
    $("#books-filter-form").on("submit", (event) => {
      event.preventDefault();
      this.loadBooks();
    });
    $("#books-category-filter").on("change", () => this.loadBooks());
    $("#books-availability-filter").on("change", () => this.render());

    // Admin: add / edit / delete
    $("#books-add-btn").on("click", () => this.openForm(null));
    $("#books-grid").on("click", ".book-edit-btn", (event) => {
      const id = Number($(event.currentTarget).data("id"));
      this.openForm(this.books.find((b) => b.id === id));
    });
    $("#books-grid").on("click", ".book-delete-btn", (event) => {
      this.deleteBook(Number($(event.currentTarget).data("id")));
    });
    $("#book-form").on("submit", (event) => {
      event.preventDefault();
      this.saveBook();
    });

    // Admin: Open Library import
    $("#books-import-btn").on("click", () => this.openImport());
    $("#isbn-search-form").on("submit", (event) => {
      event.preventDefault();
      this.lookupIsbn();
    });
    $("#isbn-import-btn").on("click", () => this.importBook());
  },

  /** params.category_id is set when the page is opened from the Categories page */
  load(params) {
    Api.get("/categories").done((categories) => {
      this.categories = categories;
      const selected = params.category_id || $("#books-category-filter").val();
      UI.fillSelect("#books-category-filter", categories, (c) => c.name, "All categories");
      $("#books-category-filter").val(selected || "");
      if (params.category_id) {
        $("#books-search").val("");
      }
      this.loadBooks();
    });
  },

  loadBooks() {
    const params = new URLSearchParams();
    const search = $("#books-search").val().trim();
    const categoryId = $("#books-category-filter").val();
    if (search) {
      params.set("search", search);
    } else if (categoryId) {
      params.set("category_id", categoryId);
    }

    Api.get("/books" + (params.toString() ? "?" + params : "")).done((books) => {
      // The API searches by text OR category; when both are used, the category is applied here
      this.books = search && categoryId ? books.filter((b) => String(b.category_id) === categoryId) : books;
      this.render();
    });
  },

  render() {
    const availability = $("#books-availability-filter").val();
    let books = this.books;
    if (availability === "available") {
      books = books.filter((b) => b.available_copies > 0);
    } else if (availability === "borrowed") {
      books = books.filter((b) => b.available_copies === 0);
    }

    if (books.length === 0) {
      $("#books-grid").html('<div class="col-12"><p class="text-muted text-center py-5">No books found.</p></div>');
      return;
    }

    const isAdmin = Auth.isAdmin();
    $("#books-grid").html(books.map((book) => `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="card h-100">
          ${UI.cover(book)}
          <div class="card-body">
            <h2 class="h6 mb-1">${UI.escape(book.title)}</h2>
            <p class="small text-muted mb-2">${UI.escape(book.author_name)}${book.category_name ? " · " + UI.escape(book.category_name) : ""}</p>
            ${book.available_copies > 0
              ? `<span class="badge bg-success">Available (${book.available_copies})</span>`
              : '<span class="badge bg-secondary">All copies borrowed</span>'}
          </div>
          <div class="card-footer bg-white d-flex justify-content-between">
            <a href="#book-details?id=${book.id}" class="btn btn-sm btn-outline-primary">Details</a>
            ${isAdmin ? `
            <div>
              <button class="btn btn-sm btn-outline-secondary book-edit-btn" data-id="${book.id}" aria-label="Edit"><i class="bi bi-pencil"></i></button>
              <button class="btn btn-sm btn-outline-danger book-delete-btn" data-id="${book.id}" aria-label="Delete"><i class="bi bi-trash"></i></button>
            </div>` : ""}
          </div>
        </div>
      </div>`).join(""));
  },

  /** Opens the modal empty (add) or filled with a book (edit) */
  openForm(book) {
    UI.hideError("#book-form-error");
    $("#book-form")[0].reset();
    $("#book-id").val(book ? book.id : "");
    $("#bookModalLabel").text(book ? "Edit book" : "Add book");

    Api.get("/authors").done((authors) => {
      UI.fillSelect("#book-author", authors, (a) => `${a.first_name} ${a.last_name}`, "Choose an author");
      UI.fillSelect("#book-category", this.categories, (c) => c.name, "No category");

      if (book) {
        $("#book-title").val(book.title);
        $("#book-isbn").val(book.isbn);
        $("#book-year").val(book.publication_year);
        $("#book-author").val(book.author_id);
        $("#book-category").val(book.category_id || "");
        $("#book-copies").val(book.total_copies);
        $("#book-cover-url").val(book.cover_url);
        $("#book-description").val(book.description);
      }
      bootstrap.Modal.getOrCreateInstance("#bookModal").show();
    });
  },

  saveBook() {
    UI.hideError("#book-form-error");
    const id = $("#book-id").val();
    const data = UI.formData("#book-form");

    const request = id ? Api.put(`/books/${id}`, data) : Api.post("/books", data);
    request
      .done(() => {
        bootstrap.Modal.getInstance("#bookModal").hide();
        UI.toast(id ? "Book updated." : "Book added.");
        this.loadBooks();
      })
      .fail((xhr) => UI.showError("#book-form-error", xhr));
  },

  deleteBook(id) {
    const book = this.books.find((b) => b.id === id);
    if (!confirm(`Delete "${book.title}"?`)) {
      return;
    }
    Api.delete(`/books/${id}`)
      .done(() => {
        UI.toast("Book deleted.");
        this.loadBooks();
      })
      .fail((xhr) => xhr.status !== 403 && UI.toast(UI.errorMessage(xhr), "danger"));
  },

  // ------------------------------------------------ Open Library import

  openImport() {
    UI.hideError("#isbn-error");
    $("#isbn-search").val("");
    $("#isbn-result").addClass("d-none");
    $("#isbn-import-btn").prop("disabled", true);
    UI.fillSelect("#isbn-category", this.categories, (c) => c.name, "No category");
    bootstrap.Modal.getOrCreateInstance("#isbnModal").show();
  },

  lookupIsbn() {
    UI.hideError("#isbn-error");
    $("#isbn-result").addClass("d-none");
    $("#isbn-import-btn").prop("disabled", true);
    $("#isbn-search-btn").prop("disabled", true).text("Searching...");

    const isbn = encodeURIComponent($("#isbn-search").val().trim());
    Api.get(`/openlibrary/isbn/${isbn}`)
      .done((book) => {
        $("#isbn-cover").html(UI.cover({ id: 0, title: book.title, cover_url: book.cover_url }, "h-100 rounded-start"));
        $("#isbn-title").text(book.title);
        $("#isbn-author").text(book.author_name);
        $("#isbn-year").text(book.publication_year ? `Published: ${book.publication_year}` : "");
        $("#isbn-exists").toggleClass("d-none", !book.already_in_library);
        $("#isbn-result").removeClass("d-none");
        $("#isbn-import-btn").prop("disabled", book.already_in_library);
      })
      .fail((xhr) => UI.showError("#isbn-error", xhr))
      .always(() => $("#isbn-search-btn").prop("disabled", false).text("Search"));
  },

  importBook() {
    UI.hideError("#isbn-error");
    const data = {
      isbn: $("#isbn-search").val().trim(),
      category_id: $("#isbn-category").val() || null,
      total_copies: $("#isbn-copies").val()
    };
    Api.post("/openlibrary/import", data)
      .done((book) => {
        bootstrap.Modal.getInstance("#isbnModal").hide();
        UI.toast(`"${book.title}" was added to the library.`);
        this.loadBooks();
      })
      .fail((xhr) => UI.showError("#isbn-error", xhr));
  }
};
