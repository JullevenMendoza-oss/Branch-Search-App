document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('themeToggle');
    const body = document.body;
    const csvFileInput = document.getElementById('csvFileInput');
    const searchInput = document.getElementById('searchInput');
    const resultsDiv = document.getElementById('results');
    let branches = [];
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

    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

    // Apply saved theme, or system preference, or default to light
    if (savedTheme) {
        applyTheme(savedTheme);
    } else if (prefersDark) {
        applyTheme('dark');
    }

    themeToggle.addEventListener('change', () => {
        const newTheme = themeToggle.checked ? 'dark' : 'light';
        applyTheme(newTheme);
        localStorage.setItem('theme', newTheme);
    });
    // --- END THEME SWITCHER LOGIC ---
    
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
            const parsedData = parseCsvToObjects(csvText);
            
            if (parsedData.length > 0) {
                branches = parsedData; // Update the main branches array
                searchInput.disabled = false;
                searchInput.placeholder = "Search by Branch, DOM, or Regional Manager...";
                resultsDiv.innerHTML = `<p>${branches.length} branch records loaded successfully. You can start searching now.</p>`;
                searchInput.focus();
            } 
            // Error case is handled by parseCsvToObjects, which writes to resultsDiv
        };

        reader.onerror = () => {
            resultsDiv.innerHTML = `<p style="color: red;">Error reading the file.</p>`;
            console.error("Error reading file");
        };

        reader.readAsText(file);
    });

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
        const rawHeaders = dataRows.shift().split(',').map(h => h.trim());
        
        // Create unique headers to handle duplicate 'Email' and 'Cellphone' columns
        const uniqueHeaders = rawHeaders.map((header, index) => {
            const lowerHeader = header.toLowerCase();
            if (lowerHeader === 'email' || lowerHeader === 'cellphone') {
                // Look backwards for the last "person" type header (DOM 1, DOM 2, or Region GM)
                for (let i = index - 1; i >= 0; i--) {
                    const prevHeader = rawHeaders[i];
                    if (['DOM 1', 'DOM 2', 'Region GM'].includes(prevHeader)) {
                        // Creates a unique key like "DOM 1 Email"
                        return `${prevHeader} ${header}`;
                    }
                }
            }
            return header; // Return original header
        });
        
        return dataRows.map(row => {
            if (row.trim() === '') return null; // Ignore empty lines

            const values = row.split(',');
            return uniqueHeaders.reduce((object, header, index) => {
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

        const html = foundBranches.map(branch => `
            <div class="result-item">
                <h2>${branch['Branch Name']}</h2>
                <p><strong>DOM 1:</strong> ${branch['DOM 1'] || 'N/A'}</p>
                <p><strong>DOM 1 Email:</strong> ${createEmailHTML(branch['DOM 1 Email'])}</p>
                <p><strong>DOM 1 Cellphone:</strong> ${createPhoneLink(branch['DOM 1 Cellphone'])}</p>
                <p><strong>DOM 2:</strong> ${branch['DOM 2'] || 'N/A'}</p>
                <p><strong>DOM 2 Email:</strong> ${createEmailHTML(branch['DOM 2 Email'])}</p>
                <p><strong>DOM 2 Cellphone:</strong> ${createPhoneLink(branch['DOM 2 Cellphone'])}</p>
                <p><strong>Region GM:</strong> ${branch['Region GM'] || 'N/A'}</p>
                <p><strong>Region GM Email:</strong> ${createEmailHTML(branch['Region GM Email'])}</p>
                <p><strong>Region GM Cellphone:</strong> ${createPhoneLink(branch['Region GM Cellphone'])}</p>
            </div>
        `).join('');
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
});