document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('themeToggle');
    const body = document.body;
    const csvFileInput = document.getElementById('csvFileInput');
    const loadCsvLabel = document.getElementById('loadCsvLabel');
    const clearDataBtn = document.getElementById('clearDataBtn');
    const columnToggleBtn = document.getElementById('columnToggleBtn');
    const columnToggleMenu = document.getElementById('columnToggleMenu');
    const searchInput = document.getElementById('searchInput');
    const resultsDiv = document.getElementById('results');
    let branches = [];
    let columnVisibility = {};
    const ROLES = ['DOM 1', 'DOM 2', 'Team Lead 1', 'Team Lead 2', 'Team Lead 3', 'Region GM'];

    // --- THEME SWITCHER LOGIC ---
    const applyTheme = (theme) => {
        if (theme === 'dark') {
            body.classList.add('dark-mode');
            themeToggle.checked = true;
        } else {
            body.classList.remove('dark-mode');
            themeToggle.checked = false;
        }
    };

    themeToggle.addEventListener('change', () => {
        const newTheme = themeToggle.checked ? 'dark' : 'light';
        applyTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    });
    // --- END THEME SWITCHER LOGIC ---

    // --- DATA PROCESSING AND UI UPDATE LOGIC ---
    function processAndStoreCsv(csvText, source = 'new') {
        const parsedData = parseCsvToObjects(csvText);
        
        if (parsedData.length > 0) {
            if (source === 'new') {
                localStorage.setItem('branchDirectoryCsv', csvText);
            }
            branches = parsedData;
            searchInput.disabled = false;
            searchInput.placeholder = "Search by Branch, DOM, or Regional Manager...";
            
            const message = source === 'storage' 
                ? `${branches.length} branch records loaded from memory. You can start searching.`
                : `${branches.length} branch records loaded successfully. You can start searching.`;
            
            resultsDiv.innerHTML = `<p>${message}</p>`;
            searchInput.focus();

            // Update UI to show that data is loaded
            loadCsvLabel.style.display = 'none';
            clearDataBtn.style.display = 'inline-block';
            columnToggleBtn.style.display = 'inline-block';
            renderColumnToggleMenu();
        } 
        // Error case is handled by parseCsvToObjects, which writes to resultsDiv
    }
    
    // --- FILE LOADING LOGIC ---
    csvFileInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) {
            return;
        }

        resultsDiv.innerHTML = `<p>Loading data...</p>`;
        const reader = new FileReader();

        reader.onload = (e) => {
            const csvText = e.target.result;
            processAndStoreCsv(csvText, 'new');
        };

        reader.onerror = () => {
            resultsDiv.innerHTML = `<p style="color: red;">Error reading the file.</p>`;
            console.error("Error reading file");
        };

        reader.readAsText(file);
    });

    clearDataBtn.addEventListener('click', () => {
        localStorage.removeItem('branchDirectoryCsv');
        branches = [];
        
        // Reset UI to its initial state without a full page reload
        searchInput.disabled = true;
        searchInput.value = '';
        searchInput.placeholder = "Load a CSV file to begin searching...";
        resultsDiv.innerHTML = `<p>Please load a Branch Directory CSV file to start.</p>`;
        loadCsvLabel.style.display = 'inline-block';
        clearDataBtn.style.display = 'none';
        columnToggleBtn.style.display = 'none';
        columnToggleMenu.style.display = 'none';
        columnToggleMenu.innerHTML = '';
    });

    // --- COLUMN VISIBILITY LOGIC ---
    function renderColumnToggleMenu() {
        columnToggleMenu.innerHTML = ''; // Clear previous items
        ROLES.forEach(role => {
            const isVisible = columnVisibility[role] !== false; // Default to true
            const checkboxHtml = `
                <label>
                    <input type="checkbox" data-role="${role}" ${isVisible ? 'checked' : ''}>
                    ${role}
                </label>
            `;
            columnToggleMenu.insertAdjacentHTML('beforeend', checkboxHtml);
        });
    }

    columnToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent the window click listener from firing immediately
        const isVisible = columnToggleMenu.style.display === 'block';
        columnToggleMenu.style.display = isVisible ? 'none' : 'block';
    });

    columnToggleMenu.addEventListener('change', (e) => {
        if (e.target.type === 'checkbox') {
            const role = e.target.dataset.role;
            columnVisibility[role] = e.target.checked;
            localStorage.setItem('columnVisibility', JSON.stringify(columnVisibility));
            // Re-render the current results with the new visibility
            searchBranches(searchInput.value);
        }
    });

    // --- INITIALIZATION ON PAGE LOAD ---
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

    columnVisibility = JSON.parse(localStorage.getItem('columnVisibility')) || {};

    const storedCsv = localStorage.getItem('branchDirectoryCsv');
    if (storedCsv) {
        processAndStoreCsv(storedCsv, 'storage');
    }

    /**
     * A simple CSV parser. It assumes the first line is the header.
     * This improved version finds the actual header row and ignores instructional text.
     * @param {string} csvText The raw CSV data as a string.
     * @returns {Array<Object>} An array of objects.
     */
    function parseCsvToObjects(csvText) {
        let allRows = csvText.trim().split('\n');

        // Find the real header row by looking for key column names from your new format (case-insensitive).
        const headerRowIndex = allRows.findIndex(row => row.toLowerCase().includes('branch name') && row.toLowerCase().includes('region gm'));

        // If no valid header is found, we can't proceed.
        if (headerRowIndex === -1) {
            const errorMsg = "Error: Could not find a valid header row in the CSV file. Please ensure the file contains columns like 'Branch Name' and 'Region GM'.";
            console.error(errorMsg);
            resultsDiv.innerHTML = `<p style="color: red;">${errorMsg}</p>`;
            return [];
        }

        // Get the header and all subsequent data rows.
        const dataRows = allRows.slice(headerRowIndex);
        const rawHeaders = dataRows.shift().split(',').map(h => h.trim().replace(/\s+/g, ' '));

        // Normalize headers to handle inconsistencies like "Cell Phone" vs "Cellphone".
        // This makes data access predictable later on.
        const headers = rawHeaders.map(h => h.replace(/Cell Phone/gi, 'Cellphone'));
        
        return dataRows.map(row => {
            if (row.trim() === '') return null; // Ignore empty lines

            const values = row.split(',');
            return headers.reduce((object, header, index) => {
                object[header] = values[index] ? values[index].trim() : '';
                return object;
            }, {});
        }).filter(Boolean); // Filter out any nulls from empty lines
    }

    const searchBranches = (searchText) => {
        const trimmedText = searchText.trim().toLowerCase();

        if (trimmedText.length === 0) {
            resultsDiv.innerHTML = '<p>Enter a branch name above to begin.</p>';
            return;
        }

        const filteredBranches = branches.filter(branch => {
            // Search through all values of the branch object for a match
            return Object.values(branch).some(value => 
                value && value.toLowerCase().includes(trimmedText)
            );
        });

        if (filteredBranches.length > 0) {
            displayResults(filteredBranches);
        } else {
            resultsDiv.innerHTML = '<p>No matching branches found.</p>';
        }
    };

    const displayResults = (foundBranches) => {
        const createEmailHTML = (email) => {
            if (!email || email.trim() === '-' || !email.includes('@')) return email;
            const copyIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
            
            return `
                <span class="email-wrapper">
                    <a href="mailto:${email}">${email}</a>
                    <button class="copy-btn" data-email="${email}" title="Copy email address">
                        ${copyIcon}
                    </button>
                </span>
            `;
        };

        const createPhoneLink = (phone) => {
            if (!phone || phone.trim() === '-') return phone;
            const telLink = phone.replace(/[^0-9+]/g, '');
            return `<a href="tel:${telLink}">${phone}</a>`;
        };

        const html = foundBranches.map(branch => {
            const fields = [
                { label: 'DOM 1', key: 'DOM 1', role: 'DOM 1' },
                { label: 'DOM 1 Email', key: 'DOM 1 Email', formatter: createEmailHTML, role: 'DOM 1' },
                { label: 'DOM 1 Cellphone', key: 'DOM 1 Cellphone', formatter: createPhoneLink, role: 'DOM 1' },
                { label: 'DOM 2', key: 'DOM 2', role: 'DOM 2' },
                { label: 'DOM 2 Email', key: 'DOM 2 Email', formatter: createEmailHTML, role: 'DOM 2' },
                { label: 'DOM 2 Cellphone', key: 'DOM 2 Cellphone', formatter: createPhoneLink, role: 'DOM 2' },
                { label: 'Team Lead 1', key: 'Team Lead 1', role: 'Team Lead 1' },
                { label: 'Team Lead 1 Email', key: 'Team Lead 1 Email', formatter: createEmailHTML, role: 'Team Lead 1' },
                { label: 'Team Lead 1 Cellphone', key: 'Team Lead 1 Cellphone', formatter: createPhoneLink, role: 'Team Lead 1' },
                { label: 'Team Lead 2', key: 'Team Lead 2', role: 'Team Lead 2' },
                { label: 'Team Lead 2 Email', key: 'Team Lead 2 Email', formatter: createEmailHTML, role: 'Team Lead 2' },
                { label: 'Team Lead 2 Cellphone', key: 'Team Lead 2 Cellphone', formatter: createPhoneLink, role: 'Team Lead 2' },
                { label: 'Team Lead 3', key: 'Team Lead 3', role: 'Team Lead 3' },
                { label: 'Team Lead 3 Email', key: 'Team Lead 3 Email', formatter: createEmailHTML, role: 'Team Lead 3' },
                { label: 'Team Lead 3 Cellphone', key: 'Team Lead 3 Cellphone', formatter: createPhoneLink, role: 'Team Lead 3' },
                { label: 'Region GM', key: 'Region GM', role: 'Region GM' },
                { label: 'Region GM Email', key: 'Region GM Email', formatter: createEmailHTML, role: 'Region GM' },
                { label: 'Region GM Cellphone', key: 'Region GM Cellphone', formatter: createPhoneLink, role: 'Region GM' },
            ];

            // Filter fields based on visibility settings
            const visibleFields = fields.filter(field => columnVisibility[field.role] !== false);

            const rows = visibleFields.map(field => {
                const data = branch[field.key];
                if (data && data.trim() !== '-') {
                    const formattedData = field.formatter ? field.formatter(data) : data;
                    return `<p><strong>${field.label}:</strong> ${formattedData}</p>`;
                }
                return ''; // Return empty string if data is not present
            }).join('');

            return `
                <div class="result-item">
                    <h2>${branch['Branch Name']}</h2>
                    ${rows}
                </div>
            `;
        }).join('');
        resultsDiv.innerHTML = html;
    };

    searchInput.addEventListener('input', (e) => searchBranches(e.target.value));

    // Event listener for all copy buttons
    resultsDiv.addEventListener('click', (event) => {
        const button = event.target.closest('.copy-btn');
        if (button) {
            const emailToCopy = button.dataset.email;
            const copyIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
            const checkIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

            if (emailToCopy) {
                navigator.clipboard.writeText(emailToCopy).then(() => {
                    button.innerHTML = checkIcon;
                    button.classList.add('copied');
                    button.disabled = true;
                    setTimeout(() => {
                        button.innerHTML = copyIcon;
                        button.classList.remove('copied');
                        button.disabled = false;
                    }, 2000);
                }).catch(err => {
                    console.error('Failed to copy email: ', err);
                });
            }
        }
    });

    // Close the column toggle menu if user clicks outside of it
    window.addEventListener('click', (e) => {
        if (!columnToggleMenu.contains(e.target) && !columnToggleBtn.contains(e.target)) {
            columnToggleMenu.style.display = 'none';
        }
    });
});