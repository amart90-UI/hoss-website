// The first video in sheet order is featured on both pages and stays in the full gallery.
(function () {
	// Resolve relative to this script so /booking/ and subfolder previews use the same file.
	const DATA_URL = new URL('../data/videos.json', document.currentScript.src);
	const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
	const container = document.getElementById('video-gallery');
	const watch = document.getElementById('watch-performance');
	const dialog = document.getElementById('performance-dialog');
	const booking = document.getElementById('booking-performance');
	const slot = watch || booking;
	let playing = null;

	// Reserve space while fetching the sheet so the booking link doesn't move under a tap.
	if (slot) {
		slot.classList.add('video-pending');
		slot.hidden = false;
	}

	function el(tag, className, text) {
		const node = document.createElement(tag);
		if (className) {
			node.className = className;
		}
		if (text !== undefined) {
			node.textContent = text;
		}
		return node;
	}

	function showMessage(text) {
		if (container) {
			container.replaceChildren(el('p', 'hardLight', text));
		}
	}

	// Removing the iframe also stops audio. Only gallery and inline players have a poster to restore.
	function resetPlaying() {
		if (playing) {
			const {frame, button} = playing;
			frame.replaceChildren();
			if (button) {
				frame.append(button);
			}
			playing = null;
		}
	}

	function loadPlayer(frame, button, video, placement) {
		resetPlaying();
		const iframe = el('iframe');
		iframe.src = 'https://www.youtube-nocookie.com/embed/' + video.id + '?autoplay=1&playsinline=1&rel=0';
		iframe.title = video.title;
		iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
		iframe.allowFullscreen = true;
		iframe.referrerPolicy = 'strict-origin-when-cross-origin';
		frame.replaceChildren(iframe);
		playing = {frame, button};
		if (button) {
			iframe.focus({preventScroll: true});
		}

		// This measures play requests, not confirmed playback. No tracking script is loaded here.
		if (placement && typeof window.gtag === 'function') {
			window.gtag('event', 'featured_video_click', {placement, video_id: video.id});
		}
	}

	function addPoster(frame, video, placement) {
		const button = el('button', 'video-play');
		button.type = 'button';
		button.setAttribute('aria-label', 'Play video: ' + video.title);
		const img = el('img');
		const base = 'https://i.ytimg.com/vi/' + video.id + '/';
		img.alt = '';
		img.width = 480;
		img.height = 360;
		img.loading = placement ? 'eager' : 'lazy';
		// Some uploads have no large thumbnail. Keep the play control usable even if images fail.
		img.addEventListener('error', () => {
			if (img.src.endsWith('/maxresdefault.jpg')) {
				img.src = base + 'hqdefault.jpg';
			} else {
				img.remove();
			}
		});
		img.src = base + (placement && window.innerWidth > 600 ? 'maxresdefault.jpg' : 'hqdefault.jpg');
		button.append(img, el('span', 'video-playicon'));
		button.addEventListener('click', () => loadPlayer(frame, button, video, placement));
		frame.append(button);
	}

	function feature(video) {
		if (booking) {
			addPoster(booking.querySelector('.video-frame'), video, 'booking');
			booking.querySelector('figcaption').textContent = video.title;
			booking.classList.remove('video-pending');
		}
		if (watch && dialog && typeof dialog.showModal === 'function') {
			const frame = dialog.querySelector('.video-frame');
			document.getElementById('performance-title').textContent = video.title;
			watch.addEventListener('click', () => {
				dialog.showModal();
				loadPlayer(frame, null, video, 'home');
			});
			// The close button, Escape and backdrop all tear down the same player.
			dialog.addEventListener('click', event => {
				if (event.target === dialog) {
					dialog.close();
				}
			});
			dialog.addEventListener('close', () => {
				if (!dialog.open && playing && playing.frame === frame) {
					resetPlaying();
				}
				watch.focus({preventScroll: true});
			});
			watch.classList.remove('video-pending');
		}
	}

	function buildItem(video) {
		const item = el('li', 'video-item');
		const frame = el('div', 'video-frame');
		addPoster(frame, video);
		item.append(frame, el('p', 'video-title', video.title));
		return item;
	}

	// Previous/next arrow buttons. Each click scrolls by most of the visible width.
	function buildArrow(direction, scroller) {
		const arrow = el('button', 'video-arrow video-arrow-' + direction, direction === 'prev' ? '\u2039' : '\u203A');
		arrow.type = 'button';
		arrow.setAttribute('aria-label', direction === 'prev' ? 'Previous videos' : 'Next videos');
		arrow.addEventListener('click', () => {
			const step = scroller.clientWidth * 0.8 * (direction === 'prev' ? -1 : 1);
			scroller.scrollBy({left: step, behavior: 'smooth'});
		});
		return arrow;
	}

	function validVideo(video) {
		return video && typeof video.id === 'string' && VIDEO_ID.test(video.id) &&
			typeof video.title === 'string' && video.title.trim().length > 0;
	}

	function render(data) {
		const rows = Array.isArray(data?.videos) ? data.videos : [];
		if (validVideo(rows[0])) {
			feature(rows[0]);
		}
		if (!container) {
			return;
		}
		const videos = rows.filter(validVideo);
		if (!videos.length) {
			showMessage('Videos coming soon.');
			return;
		}
		const list = el('ul', 'video-list');
		videos.forEach(video => list.append(buildItem(video)));

		const scroller = el('div', 'video-scroller');
		scroller.tabIndex = 0;
		scroller.setAttribute('role', 'region');
		scroller.setAttribute('aria-label', 'Video gallery (scroll horizontally)');
		scroller.append(list);

		const wrapper = el('div', 'video-gallery-inner');
		wrapper.append(buildArrow('prev', scroller), scroller, buildArrow('next', scroller));
		container.replaceChildren(wrapper);

		if (typeof data.channel_url === 'string' && /^https:\/\//.test(data.channel_url)) {
			const more = el('p', 'more-link');
			const link = el('a', '', 'Watch more on YouTube \u279E');
			link.href = data.channel_url;
			link.target = '_blank';
			link.rel = 'noopener';
			more.append(link);
			container.append(more);
		}
	}

	fetch(DATA_URL)
		.then(response => {
			if (!response.ok) {
				throw new Error('HTTP ' + response.status);
			}
			return response.json();
		})
		.then(render)
		.catch(error => {
			console.error('Could not load ' + DATA_URL + ':', error);
			showMessage('Videos are unavailable right now.');
		})
		.finally(() => {
			if (slot && slot.classList.contains('video-pending')) {
				slot.hidden = true;
			}
		});
})();
