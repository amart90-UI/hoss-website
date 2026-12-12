// Booking page: the "Where we've played" cards.
// Built from data/venue-history.json (scripts/generate_venue_history.py: the most-played venues,
// each with its logo file from img/venues/ when one exists).
(function () {
	const section = document.getElementById('played');
	const list = document.getElementById('booking-venues');
	if (!section || !list) {
		return;
	}
	// Only http(s) links are used.
	function safeUrl(url) {
		return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : null;
	}
	// Logo paths are relative to the site root; this page lives in /booking/.
	function safeLogo(path) {
		return typeof path === 'string' && /^img\/venues\/[\w.-]+$/.test(path) ? '../' + path : null;
	}
	function text(tag, className, content) {
		const node = document.createElement(tag);
		node.className = className;
		node.textContent = content;
		return node;
	}
	function renderCard(venue) {
		const name = typeof venue.venue === 'string' ? venue.venue.trim() : '';
		if (!name) {
			return null;
		}
		const url = safeUrl(venue.url);
		const logoSrc = safeLogo(venue.logo);
		const tile = document.createElement(url ? 'a' : 'div');
		tile.className = 'booking-venue-logo';
		if (venue.logo_background === 'white' || venue.logo_background === 'black') {
			tile.classList.add('booking-venue-logo-' + venue.logo_background);
		}
		if (url) {
			tile.href = url;
			tile.target = '_blank';
			tile.rel = 'noopener';
			tile.setAttribute('aria-label', name + ' website');
		}
		const initial = () => text('span', 'booking-venue-initial', name.charAt(0).toUpperCase());
		if (logoSrc) {
			const img = document.createElement('img');
			img.src = logoSrc;
			img.alt = name + ' logo';
			img.loading = 'lazy';
			img.addEventListener('error', () => img.replaceWith(initial()));
			tile.append(img);
		} else {
			tile.append(initial());
		}
		const item = document.createElement('li');
		item.className = 'booking-venue-card';
		item.append(tile, text('p', 'booking-venue-name', name));
		const place = [venue.city, venue.state].filter(part => typeof part === 'string' && part.trim()).join(', ');
		if (place) {
			item.append(text('p', 'booking-venue-city', place));
		}
		if (Number.isInteger(venue.count) && venue.count > 0) {
			item.append(text('p', 'booking-venue-count', venue.count + (venue.count === 1 ? ' show' : ' shows')));
		}
		return item;
	}
	function render(venues) {
		const cards = (Array.isArray(venues) ? venues : []).map(renderCard).filter(Boolean);
		if (cards.length === 0) {
			return;
		}
		list.replaceChildren(...cards);
		section.hidden = false;
	}
	fetch('../data/venue-history.json')
		.then(response => {
			if (!response.ok) {
				throw new Error('HTTP ' + response.status);
			}
			return response.json();
		})
		.then(render)
		.catch(error => console.warn('Could not load venue history:', error));
})();
