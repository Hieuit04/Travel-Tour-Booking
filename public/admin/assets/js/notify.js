// Admin Realtime Notifications (Socket.IO)
(() => {
  const notifyRoot = document.querySelector('[data-admin-notify]');
  if (!notifyRoot) return;

  const toggleBtn = notifyRoot.querySelector('[data-notify-toggle]');
  const badgeEl = notifyRoot.querySelector('[data-notify-badge]');
  const listEl = notifyRoot.querySelector('[data-notify-list]');
  const readAllBtn = notifyRoot.querySelector('[data-notify-read-all]');
  const deleteAllBtn = notifyRoot.querySelector('[data-notify-delete-all]');

  const ICON_MAP = {
    order: 'fa-solid fa-bag-shopping',
    payment: 'fa-solid fa-circle-check',
    cancel: 'fa-solid fa-circle-xmark',
    refund: 'fa-solid fa-rotate-left',
    contact: 'fa-solid fa-envelope',
    system: 'fa-solid fa-bell',
  };

  const updateBadge = (count) => {
    if (!badgeEl) return;
    const num = Number(count) || 0;
    if (num <= 0) {
      badgeEl.textContent = '0';
      badgeEl.classList.add('is-hidden');
    } else {
      badgeEl.textContent = num > 99 ? '99+' : String(num);
      badgeEl.classList.remove('is-hidden');
    }
  };

  const renderEmptyIfNeeded = () => {
    if (!listEl) return;
    const hasItems = listEl.querySelector('.inner-notify-item');
    const hasEmpty = listEl.querySelector('[data-notify-empty]');
    if (!hasItems && !hasEmpty) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'inner-notify-empty';
      emptyEl.dataset.notifyEmpty = '';
      emptyEl.textContent = 'Chưa có thông báo nào';
      listEl.appendChild(emptyEl);
    }
  };

  const buildNotificationElement = (item) => {
    const type = ICON_MAP[item.type] ? item.type : 'system';
    const link = item.link || '';

    const wrapper = document.createElement('div');
    wrapper.className = `inner-notify-item${item.isRead ? '' : ' is-unread'}`;
    wrapper.dataset.notifyId = item.id;
    wrapper.dataset.notifyLink = link;

    const bodyLink = document.createElement('a');
    bodyLink.className = 'inner-notify-body';
    bodyLink.href = link || 'javascript:void(0)';
    bodyLink.dataset.notifyBody = '';

    const iconWrap = document.createElement('div');
    iconWrap.className = `inner-notify-icon type-${type}`;
    const icon = document.createElement('i');
    icon.className = ICON_MAP[type];
    iconWrap.appendChild(icon);

    const content = document.createElement('div');
    content.className = 'inner-notify-content';

    const title = document.createElement('div');
    title.className = 'inner-notify-item-title';
    title.textContent = item.title || 'Thông báo';

    const desc = document.createElement('div');
    desc.className = 'inner-notify-item-desc';
    desc.textContent = item.message || '';

    const time = document.createElement('div');
    time.className = 'inner-notify-item-time';
    time.textContent = item.timeFormatted || '';

    content.appendChild(title);
    content.appendChild(desc);
    content.appendChild(time);

    const dot = document.createElement('span');
    dot.className = 'inner-notify-dot';

    bodyLink.appendChild(iconWrap);
    bodyLink.appendChild(content);
    bodyLink.appendChild(dot);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'inner-notify-delete';
    deleteBtn.dataset.notifyDelete = '';
    deleteBtn.title = 'Xóa thông báo';
    deleteBtn.setAttribute('aria-label', 'Xóa thông báo');
    const trashIcon = document.createElement('i');
    trashIcon.className = 'fa-regular fa-trash-can';
    deleteBtn.appendChild(trashIcon);

    wrapper.appendChild(bodyLink);
    wrapper.appendChild(deleteBtn);

    return wrapper;
  };

  // Toggle dropdown
  if (toggleBtn) {
    toggleBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      notifyRoot.classList.toggle('is-open');
    });
  }

  // Đóng dropdown khi click ra ngoài hoặc nhấn Escape
  document.addEventListener('click', (event) => {
    if (!notifyRoot.contains(event.target)) {
      notifyRoot.classList.remove('is-open');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      notifyRoot.classList.remove('is-open');
    }
  });

  // Xử lý click trong danh sách thông báo (đọc hoặc xóa 1 thông báo)
  if (listEl) {
    listEl.addEventListener('click', async (event) => {
      const itemEl = event.target.closest('[data-notify-id]');
      if (!itemEl) return;

      const id = itemEl.dataset.notifyId;

      // 1. Click nút xóa 1 thông báo
      const deleteBtn = event.target.closest('[data-notify-delete]');
      if (deleteBtn) {
        event.preventDefault();
        event.stopPropagation();
        if (!id) return;

        itemEl.remove();
        renderEmptyIfNeeded();
        try {
          const res = await fetch(`/${pathAdmin}/notifications/delete/${id}`, {
            method: 'PATCH',
          });
          const data = await res.json();
          if (data.code === 'success') {
            updateBadge(data.unreadCount);
          }
        } catch (err) {
          console.error(err);
        }
        return;
      }

      // 2. Click vào nội dung thông báo -> đánh dấu đã đọc & chuyển trang
      const link = itemEl.dataset.notifyLink;
      const isUnread = itemEl.classList.contains('is-unread');

      if (isUnread && id) {
        event.preventDefault();
        itemEl.classList.remove('is-unread');
        try {
          const res = await fetch(`/${pathAdmin}/notifications/read/${id}`, {
            method: 'PATCH',
            keepalive: true,
          });
          const data = await res.json();
          if (data.code === 'success') {
            updateBadge(data.unreadCount);
          }
        } catch (err) {
          console.error(err);
        }
        if (link) {
          window.location.href = link;
        }
      }
    });
  }

  // Đánh dấu tất cả đã đọc
  if (readAllBtn) {
    readAllBtn.addEventListener('click', async (event) => {
      event.preventDefault();
      try {
        const res = await fetch(`/${pathAdmin}/notifications/read-all`, {
          method: 'PATCH',
        });
        const data = await res.json();
        if (data.code === 'success') {
          updateBadge(0);
          if (listEl) {
            listEl.querySelectorAll('.inner-notify-item.is-unread').forEach((el) => {
              el.classList.remove('is-unread');
            });
          }
        }
      } catch (err) {
        console.error(err);
      }
    });
  }

  // Xóa tất cả thông báo
  if (deleteAllBtn) {
    deleteAllBtn.addEventListener('click', async (event) => {
      event.preventDefault();
      if (listEl && !listEl.querySelector('.inner-notify-item')) return;

      try {
        const res = await fetch(`/${pathAdmin}/notifications/delete-all`, {
          method: 'PATCH',
        });
        const data = await res.json();
        if (data.code === 'success') {
          updateBadge(0);
          if (listEl) {
            listEl.innerHTML = '';
            renderEmptyIfNeeded();
          }
        }
      } catch (err) {
        console.error(err);
      }
    });
  }

  // Kết nối Socket.IO realtime
  if (typeof io !== 'undefined') {
    const socket = io();

    socket.on('admin:new-notification', (payload) => {
      if (!payload || !payload.notification) return;
      const { notification, unreadCount } = payload;

      updateBadge(unreadCount);

      if (listEl) {
        const emptyEl = listEl.querySelector('[data-notify-empty]');
        if (emptyEl) emptyEl.remove();

        const newEl = buildNotificationElement(notification);
        listEl.prepend(newEl);

        const allItems = listEl.querySelectorAll('.inner-notify-item');
        if (allItems.length > 30) {
          for (let i = 30; i < allItems.length; i++) {
            allItems[i].remove();
          }
        }
      }

      // Hiệu ứng rung chuông
      notifyRoot.classList.remove('is-ringing');
      void notifyRoot.offsetWidth;
      notifyRoot.classList.add('is-ringing');

      // Hiển thị toast bằng Notyf có sẵn
      if (typeof notyf !== 'undefined') {
        notyf.success(`${notification.title}: ${notification.message}`);
      }
    });

    socket.on('admin:notification-read', (payload) => {
      if (!payload) return;
      updateBadge(payload.unreadCount);
      if (listEl && payload.id) {
        const target = listEl.querySelector(`[data-notify-id="${payload.id}"]`);
        if (target) target.classList.remove('is-unread');
      }
    });

    socket.on('admin:notification-read-all', () => {
      updateBadge(0);
      if (listEl) {
        listEl.querySelectorAll('.inner-notify-item.is-unread').forEach((el) => {
          el.classList.remove('is-unread');
        });
      }
    });

    socket.on('admin:notification-deleted', (payload) => {
      if (!payload) return;
      updateBadge(payload.unreadCount);
      if (listEl && payload.id) {
        const target = listEl.querySelector(`[data-notify-id="${payload.id}"]`);
        if (target) target.remove();
        renderEmptyIfNeeded();
      }
    });

    socket.on('admin:notification-deleted-all', () => {
      updateBadge(0);
      if (listEl) {
        listEl.innerHTML = '';
        renderEmptyIfNeeded();
      }
    });
  }
})();
