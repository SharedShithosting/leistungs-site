// The site is static, so there is nothing here that could send a mail. The
// form hands the message to the visitor's own mail program instead, and says
// so: whoever has none still gets the address to write to.
(function () {
	const form = document.getElementById('kontaktformular');
	const hinweis = document.getElementById('kontakt-hinweis');

	form.addEventListener('submit', function (event) {
		event.preventDefault();
		const name = form.elements.name.value.trim();
		const email = form.elements.email.value.trim();
		// a mailto link wants CRLF, and %20 rather than + for a space
		const text = form.elements.message.value.trim().replace(/\r?\n/g, '\r\n');
		const betreff = 'Nachricht von ' + name + ' über die Website';
		const inhalt = text + '\r\n\r\n' + name + '\r\n' + email;

		hinweis.hidden = false;
		window.location.href = form.getAttribute('action') +
			'?subject=' + encodeURIComponent(betreff) +
			'&body=' + encodeURIComponent(inhalt);
	});

	form.addEventListener('reset', function () {
		hinweis.hidden = true;
	});
})();
