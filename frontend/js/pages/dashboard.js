/**
 * Dashboard: different content for each role.
 *   admin  -> library statistics, recent loans, popular categories
 *   member -> personal statistics, own current loans, books available to borrow
 */
Pages.dashboard = {
  load() {
    const user = Auth.user();
    $("#dash-name").text(user.first_name);

    if (Auth.isAdmin()) {
      this.loadAdmin();
    } else {
      this.loadMember();
    }
  },

  loadAdmin() {
    Api.get("/books").done((books) => $("#dash-books").text(books.length));

    Api.get("/users").done((users) => {
      $("#dash-members").text(users.filter((u) => u.role === "member").length);
    });

    Api.get("/loans").done((loans) => {
      $("#dash-active").text(loans.filter((l) => l.status !== "returned").length);
      $("#dash-overdue").text(loans.filter((l) => l.status === "overdue").length);

      const recent = loans.slice(0, 5); // the API returns the newest loans first
      $("#dash-recent-loans").html(recent.length === 0 ? UI.emptyRow(4, "No loans yet.") : recent.map((loan) => `
        <tr>
          <td>${UI.escape(loan.book_title)}</td>
          <td>${UI.escape(loan.user_name)}</td>
          <td>${UI.date(loan.due_date)}</td>
          <td>${UI.loanStatusBadge(loan.status)}</td>
        </tr>`).join(""));
    });

    Api.get("/categories").done((categories) => {
      const top = [...categories].sort((a, b) => b.book_count - a.book_count).slice(0, 5);
      $("#dash-categories").html(top.map((category) => `
        <li class="list-group-item d-flex justify-content-between">
          ${UI.escape(category.name)} <span class="badge bg-secondary">${category.book_count}</span>
        </li>`).join(""));
    });
  },

  loadMember() {
    Api.get("/users/me/loans").done((loans) => {
      const active = loans.filter((l) => l.status !== "returned");
      $("#dash-my-active").text(active.length);
      $("#dash-my-overdue").text(loans.filter((l) => l.status === "overdue").length);
      $("#dash-my-returned").text(loans.filter((l) => l.status === "returned").length);

      $("#dash-my-loans").html(active.length === 0 ? UI.emptyRow(3, "You have no borrowed books.") : active.map((loan) => `
        <tr>
          <td><a href="#book-details?id=${loan.book_id}">${UI.escape(loan.book_title)}</a></td>
          <td>${UI.date(loan.due_date)}</td>
          <td>${UI.loanStatusBadge(loan.status)}</td>
        </tr>`).join(""));
    });

    Api.get("/books").done((books) => {
      const available = books.filter((b) => b.available_copies > 0).slice(0, 5);
      $("#dash-available-books").html(available.map((book) => `
        <li class="list-group-item d-flex justify-content-between align-items-center">
          <span><a href="#book-details?id=${book.id}">${UI.escape(book.title)}</a>
            <span class="text-muted small">· ${UI.escape(book.author_name)}</span></span>
          <span class="badge bg-success">${book.available_copies} available</span>
        </li>`).join(""));
    });
  }
};
