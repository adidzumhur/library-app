/**
 * Small helpers used by all pages: escaping text, messages, dates, badges and book covers.
 */
const UI = {
  /** Makes text safe to put into HTML (prevents XSS from data in the database) */
  escape(value) {
    return $("<div>").text(value ?? "").html();
  },

  /** Short message in the bottom-right corner. type: success, danger, warning, info */
  toast(message, type = "success") {
    const $toast = $(`
      <div class="toast align-items-center text-bg-${type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="d-flex">
          <div class="toast-body">${UI.escape(message)}</div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
      </div>`);
    $("#toast-container").append($toast);
    const toast = new bootstrap.Toast($toast[0], { delay: 4000 });
    $toast.on("hidden.bs.toast", () => $toast.remove());
    toast.show();
  },

  /**
   * Turns an error response from the API into one readable message.
   * Validation errors look like {message: "Validation failed.", errors: {title: "title is required."}}
   */
  errorMessage(xhr) {
    const body = xhr.responseJSON;
    if (!body) {
      return "The server is not reachable. Please try again.";
    }
    if (body.errors) {
      return Object.values(body.errors).join(" ");
    }
    return body.message;
  },

  /** Shows an API error in an alert box (e.g. inside a form or modal) */
  showError(selector, xhr) {
    // 403 is already shown as a message by api.js
    if (xhr.status === 403) {
      return;
    }
    $(selector).removeClass("d-none").text(UI.errorMessage(xhr));
  },

  hideError(selector) {
    $(selector).addClass("d-none").text("");
  },

  /** "2026-11-05" or "2026-11-05 14:20:00" -> "05.11.2026" */
  date(value) {
    if (!value) {
      return "-";
    }
    const [year, month, day] = value.substring(0, 10).split("-");
    return `${day}.${month}.${year}`;
  },

  stars(rating) {
    const full = Math.round(rating || 0);
    return "★".repeat(full) + "☆".repeat(5 - full);
  },

  loanStatusBadge(status) {
    const colors = { borrowed: "primary", overdue: "danger", returned: "success" };
    return `<span class="badge bg-${colors[status] || "secondary"}">${UI.escape(status)}</span>`;
  },

  /** Cover image from Open Library, or a colored placeholder with the title */
  cover(book, extraClass = "") {
    if (book.cover_url) {
      return `<img src="${UI.escape(book.cover_url)}" alt="Cover of ${UI.escape(book.title)}" class="book-cover-img ${extraClass}">`;
    }
    const color = (book.id % 4) + 1;
    return `<div class="book-cover cover-${color} ${extraClass}">${UI.escape(book.title)}</div>`;
  },

  /** Fills a <select> with options, e.g. authors or categories */
  fillSelect(selector, items, getLabel, emptyLabel = null) {
    const $select = $(selector).empty();
    if (emptyLabel !== null) {
      $select.append(`<option value="">${UI.escape(emptyLabel)}</option>`);
    }
    items.forEach((item) => {
      $select.append(`<option value="${item.id}">${UI.escape(getLabel(item))}</option>`);
    });
  },

  /** Reads all fields of a form into an object: {name: value} */
  formData(selector) {
    const data = {};
    $(selector).serializeArray().forEach((field) => {
      data[field.name] = field.value.trim();
    });
    return data;
  },

  emptyRow(columns, text) {
    return `<tr><td colspan="${columns}" class="text-center text-muted py-4">${UI.escape(text)}</td></tr>`;
  }
};
