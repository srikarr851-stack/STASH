/* ============================================
   Stash Library Screen
   ============================================ */

export class StashLibraryScreen {
  constructor(app) {
    this.app = app;
    this.searchQuery = '';
    this.filteredItems = [];
  }

  render() {
    const screen = document.createElement('div');
    screen.className = 'screen';
    
    screen.innerHTML = `
      <div class="screen-header">
        <div style="display:flex;align-items:center;gap:1rem;">
          <button class="btn btn-secondary" id="btn-back" style="padding:0.5rem 0.75rem;border-radius:var(--radius-full);">←</button>
          <div style="flex:1;">
            <h2 style="font-size:1.25rem;">Stash Library</h2>
            <p class="text-muted text-sm">${this.app.stashItems.length} items stashed</p>
          </div>
        </div>
        
        <!-- Search -->
        <div style="margin-top:1rem;">
          <input type="text" class="input" id="search-input" placeholder="Search your stash..." style="padding-left:2.5rem;">
          <span style="position:absolute;left:1rem;top:50%;transform:translateY(-50%);color:var(--text-secondary);">🔍</span>
        </div>
      </div>
      
      <div class="screen-content">
        <div id="stash-list" style="display:flex;flex-direction:column;gap:0.75rem;">
          ${this.renderStashItems()}
        </div>
        
        ${this.app.stashItems.length === 0 ? this.renderEmptyState() : ''}
      </div>
      
      <div class="screen-footer">
        <div style="display:flex;gap:0.5rem;">
          <button class="btn btn-secondary" id="btn-paste" style="flex:1;">📋 Paste</button>
          <button class="btn btn-primary" id="btn-add" style="flex:1;">+ Add Item</button>
        </div>
      </div>
    `;

    this.bindEvents(screen);
    return screen;
  }

  renderStashItems() {
    const items = this.searchQuery 
      ? this.app.stashItems.filter(item => 
          item.content.toLowerCase().includes(this.searchQuery.toLowerCase())
        )
      : this.app.stashItems;

    if (items.length === 0) return '';

    return items.map((item, index) => `
      <div class="card stash-item animate-slide-up" data-id="${item.id}" style="animation-delay:${index * 0.05}s;position:relative;overflow:hidden;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;">
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.25rem;">
              <span style="font-size:0.875rem;">${this.getItemIcon(item.type)}</span>
              <span class="badge" style="font-size:0.6rem;">${item.type.toUpperCase()}</span>
              ${item.pinned ? '<span class="badge badge-lime" style="font-size:0.6rem;">📌 PINNED</span>' : ''}
            </div>
            <p style="font-size:0.9rem;word-break:break-word;margin-bottom:0.5rem;">${this.truncateContent(item.content)}</p>
            <div class="text-muted" style="font-size:0.7rem;">
              ${this.formatDate(item.createdAt)}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.25rem;">
            <button class="btn-icon btn-copy" data-id="${item.id}" title="Copy">📋</button>
            <button class="btn-icon btn-pin ${item.pinned ? 'active' : ''}" data-id="${item.id}" title="Pin">${item.pinned ? '📌' : '📍'}</button>
            <button class="btn-icon btn-delete" data-id="${item.id}" title="Delete">🗑️</button>
          </div>
        </div>
      </div>
      <style>
        .btn-icon {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-base);
          border: 1px solid var(--border-hairline);
          border-radius: var(--radius-sm);
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.875rem;
        }
        .btn-icon:hover {
          background: var(--border-hairline);
          transform: scale(1.1);
        }
        .btn-icon:active {
          transform: scale(0.9);
        }
        .btn-pin.active {
          background: rgba(198, 255, 61, 0.2);
          border-color: var(--accent-lime);
        }
      </style>
    `).join('');
  }

  renderEmptyState() {
    return `
      <div style="text-align:center;padding:3rem 1rem;">
        <div style="font-size:4rem;margin-bottom:1rem;">📋</div>
        <h3 style="margin-bottom:0.5rem;">Your stash is empty</h3>
        <p class="text-muted text-sm" style="margin-bottom:1.5rem;">
          Save text, links, and images from anywhere using the share sheet or paste button
        </p>
        <button class="btn btn-primary" id="btn-add-first">Add Your First Item</button>
      </div>
    `;
  }

  getItemIcon(type) {
    switch (type) {
      case 'text': return '📝';
      case 'link': return '🔗';
      case 'image': return '🖼️';
      default: return '📦';
    }
  }

  truncateContent(content) {
    if (content.length > 100) {
      return content.substring(0, 100) + '...';
    }
    return content;
  }

  formatDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return date.toLocaleDateString();
  }

  bindEvents(screen) {
    // Back button
    screen.querySelector('#btn-back').addEventListener('click', () => {
      this.app.navigate('home');
    });

    // Search
    const searchInput = screen.querySelector('#search-input');
    searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value;
      const stashList = screen.querySelector('#stash-list');
      stashList.innerHTML = this.renderStashItems();
      this.bindItemEvents(screen);
    });

    // Add button
    screen.querySelector('#btn-add').addEventListener('click', () => {
      this.showAddDialog(screen);
    });

    // Paste button
    screen.querySelector('#btn-paste').addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          await this.addItem(screen, 'text', text);
        }
      } catch (e) {
        alert('Unable to read clipboard. Please use the Add button instead.');
      }
    });

    // First item button (if empty state)
    const firstBtn = screen.querySelector('#btn-add-first');
    if (firstBtn) {
      firstBtn.addEventListener('click', () => {
        this.showAddDialog(screen);
      });
    }

    this.bindItemEvents(screen);
  }

  bindItemEvents(screen) {
    // Copy buttons
    const copyBtns = screen.querySelectorAll('.btn-copy');
    copyBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const item = this.app.stashItems.find(i => i.id === id);
        if (item) {
          await this.app.nativeBridge.copyToClipboard(item.content);
          btn.textContent = '✓';
          setTimeout(() => {
            btn.textContent = '📋';
          }, 1000);
        }
      });
    });

    // Pin buttons
    const pinBtns = screen.querySelectorAll('.btn-pin');
    pinBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const item = this.app.stashItems.find(i => i.id === id);
        if (item) {
          item.pinned = !item.pinned;
          await this.app.saveStashItems();
          const stashList = screen.querySelector('#stash-list');
          stashList.innerHTML = this.renderStashItems();
          this.bindItemEvents(screen);
        }
      });
    });

    // Delete buttons
    const deleteBtns = screen.querySelectorAll('.btn-delete');
    deleteBtns.forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const item = this.app.stashItems.find(i => i.id === id);
        if (item && confirm('Delete this item?')) {
          this.app.stashItems = this.app.stashItems.filter(i => i.id !== id);
          await this.app.saveStashItems();
          const stashList = screen.querySelector('#stash-list');
          stashList.innerHTML = this.renderStashItems();
          if (this.app.stashItems.length === 0) {
            const content = screen.querySelector('.screen-content');
            content.innerHTML = this.renderEmptyState();
            const firstBtn = content.querySelector('#btn-add-first');
            if (firstBtn) {
              firstBtn.addEventListener('click', () => {
                this.showAddDialog(screen);
              });
            }
          } else {
            this.bindItemEvents(screen);
          }
        }
      });
    });
  }

  showAddDialog(screen) {
    const dialog = document.createElement('div');
    dialog.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      animation: fadeIn 0.2s ease-out;
    `;
    
    dialog.innerHTML = `
      <div class="panel" style="width:90%;max-width:400px;animation:slideUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);">
        <h3 style="margin-bottom:1rem;">Add to Stash</h3>
        
        <div style="display:flex;flex-direction:column;gap:0.75rem;margin-bottom:1rem;">
          <select class="input" id="item-type">
            <option value="text">Text</option>
            <option value="link">Link</option>
            <option value="image">Image URL</option>
          </select>
          
          <textarea class="input" id="item-content" rows="4" placeholder="Paste or type content..." style="resize:none;"></textarea>
        </div>
        
        <div style="display:flex;gap:0.5rem;">
          <button class="btn btn-secondary" id="btn-cancel" style="flex:1;">Cancel</button>
          <button class="btn btn-primary" id="btn-save" style="flex:1;">Save</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(dialog);
    
    dialog.querySelector('#btn-cancel').addEventListener('click', () => {
      dialog.remove();
    });
    
    dialog.querySelector('#btn-save').addEventListener('click', async () => {
      const type = dialog.querySelector('#item-type').value;
      const content = dialog.querySelector('#item-content').value.trim();
      
      if (content) {
        await this.addItem(screen, type, content);
        dialog.remove();
      }
    });
    
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        dialog.remove();
      }
    });
  }

  async addItem(screen, type, content) {
    const item = {
      id: Date.now().toString(),
      type,
      content,
      pinned: false,
      createdAt: Date.now(),
    };
    
    this.app.stashItems.unshift(item);
    await this.app.saveStashItems();
    
    const stashList = screen.querySelector('#stash-list');
    stashList.innerHTML = this.renderStashItems();
    this.bindItemEvents(screen);
    
    // Update header count
    const header = screen.querySelector('.screen-header p');
    if (header) {
      header.textContent = `${this.app.stashItems.length} items stashed`;
    }
  }
}
