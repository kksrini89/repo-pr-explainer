/**
 * Angular PR Explainer Frontend
 * Client-side application for interacting with the API
 */

// API configuration
const API_BASE = '/api';

// DOM Elements
const analyzePRsBtn = document.getElementById('analyzePRsBtn');
const listPRsBtn = document.getElementById('listPRsBtn');
const limitInput = document.getElementById('limitInput');
const output = document.getElementById('output');
const loading = document.getElementById('loading');
const stats = document.getElementById('stats');

// Event Listeners
analyzePRsBtn.addEventListener('click', () => {
  const limit = parseInt(limitInput.value) || 10;
  analyzePRs(limit);
});

listPRsBtn.addEventListener('click', listCachedPRs);

limitInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const limit = parseInt(limitInput.value) || 10;
    analyzePRs(limit);
  }
});

/**
 * Analyze PRs by calling the API
 * @param {number} limit - Maximum number of PRs to analyze
 */
async function analyzePRs(limit) {
  try {
    // Validate input
    if (limit < 1 || limit > 50) {
      showError('Please enter a number between 1 and 50');
      return;
    }

    // Show loading state
    loading.style.display = 'flex';
    output.innerHTML = '';
    stats.innerHTML = '';
    stats.style.display = 'none';

    console.log(`[App] Analyzing ${limit} PRs...`);

    // Call API
    const response = await fetch(`${API_BASE}/analyze-prs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        limit, 
        filter: 'feat',
        since: null 
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to analyze PRs');
    }

    console.log('[App] Analysis complete:', data);
    displayResults(data);
  } catch (error) {
    console.error('[App] Error:', error);
    showError(error.message);
  } finally {
    loading.style.display = 'none';
  }
}

/**
 * List cached PRs from the database
 */
async function listCachedPRs() {
  try {
    // Show loading state
    loading.style.display = 'flex';
    output.innerHTML = '';
    stats.innerHTML = '';
    stats.style.display = 'none';

    console.log('[App] Fetching cached PRs...');

    const response = await fetch(`${API_BASE}/list-prs`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch cached PRs');
    }

    console.log('[App] Cached PRs loaded:', data);
    displayResults(data);
  } catch (error) {
    console.error('[App] Error:', error);
    showError(error.message);
  } finally {
    loading.style.display = 'none';
  }
}

/**
 * Display results on the page
 * @param {Object} data - Result data from API
 */
function displayResults(data) {
  // Display statistics
  if (data.stats) {
    const statsHtml = `
      <div class="stat-box">
        <div class="stat-value">${data.stats.total}</div>
        <div class="stat-label">Total PRs</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${data.stats.cached || 0}</div>
        <div class="stat-label">Cached</div>
      </div>
      <div class="stat-box">
        <div class="stat-value">${data.stats.new || 0}</div>
        <div class="stat-label">New</div>
      </div>
    `;
    stats.innerHTML = statsHtml;
    stats.style.display = 'grid';
  }

  // Display PRs
  if (data.prs && data.prs.length > 0) {
    const prsHtml = data.prs.map(pr => `
      <div class="pr-card">
        <div class="pr-title">
          <a href="${pr.url}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(pr.title)}
          </a>
        </div>
        <div class="pr-meta">
          <span>👤 by <strong>${escapeHtml(pr.author)}</strong></span>
          <span>📍 Status: <span class="pr-tag ${pr.status}">${pr.status}</span></span>
          ${pr.cached ? '<span>💾 Cached</span>' : '<span>✨ Fresh</span>'}
        </div>
        <div class="pr-description">
          ${escapeHtml(pr.description.substring(0, 500))}${pr.description.length > 500 ? '...' : ''}
        </div>
      </div>
    `).join('');
    output.innerHTML += prsHtml;
  } else {
    output.innerHTML = `
      <div class="empty-state">
        <p>📭 No PRs found</p>
        <p style="font-size: 0.9rem; margin-top: 0.5rem;">Try analyzing PRs or checking back later</p>
      </div>
    `;
  }

  // Smooth scroll to results
  setTimeout(() => {
    stats.scrollIntoView({ behavior: 'smooth' });
  }, 100);
}

/**
 * Show error message
 * @param {string} message - Error message to display
 */
function showError(message) {
  output.innerHTML = `
    <div class="error">
      <strong>❌ Error:</strong> ${escapeHtml(message)}
    </div>
  `;
  stats.style.display = 'none';
}

/**
 * Escape HTML special characters to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Initialize the app
 */
function initializeApp() {
  console.log('[App] Angular PR Explainer initialized');
  
  // Set focus to limit input
  limitInput.focus();
  
  // Optional: Show a welcome message
  console.log('Welcome to Angular PR Explainer!');
  console.log('API Base:', API_BASE);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initializeApp);
