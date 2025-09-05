# Branch Directory Search

A simple, fast, and modern client-side web application to search a branch directory from a local CSV file. This tool is designed for quick access to contact information without needing a database or a web server.

## Features

*   **Dynamic CSV Loading**: Load any CSV file directly from your computer. No need to edit code to update the directory.
*   **Multi-field Search**: Instantly search by Branch Name, DOM 1, DOM 2, or Region GM.
*   **Dark & Light Mode**: Includes a theme switcher that detects and remembers your system's or your chosen preference.
*   **Clickable Contacts**: Email addresses and phone numbers are automatically converted into clickable `mailto:` and `tel:` links.
*   **Copy to Clipboard**: A convenient copy button is placed next to every email address.
*   **Fully Client-Side**: Runs entirely in your web browser. No internet connection or web server is required after loading the page.

## How to Use

1.  **Open the App**: Simply open the `index.html` file in your preferred web browser (e.g., Chrome, Firefox, Edge).
2.  **Load Your Data**: Click the **"Load CSV"** button in the top-right corner.
3.  **Select Your File**: Choose the branch directory CSV file from your computer.
4.  **Search**: Once the file is loaded, the search bar will be enabled. Start typing to filter the results instantly.

## Required CSV File Format

For the application to work correctly, your CSV file **must** contain a header row with column names like `Branch Name`, `DOM 1`, `Team Lead 1`, and `Region GM`. The exact capitalization and spacing (e.g., `Cell Phone` vs. `Cellphone`) does not matter.

### Header Structure

The parser is designed to handle a structured format where each person has their own uniquely named columns for contact information.

**Example Header Row:**

```
Branch Name,DOM 1,Email,Cellphone,DOM 2,Email,Cellphone,Region GM,Email,Cellphone
```

### Data Structure Example

Here is an example of what two rows of data should look like in your CSV file:

```csv
Branch Name,DOM 1,Email,Cellphone,DOM 2,Email,Cellphone,Region GM,Email,Cellphone
Van Nuys,David Villagrana,david.v@example.com,818-555-1111,Eric Silberman,eric.s@example.com,818-555-2222,Johnny Sanchez,johnny.s@example.com,818-555-3333
Lancaster,Juan Valdez,juan.v@example.com,818-555-4444,-,-,-,Johnny Sanchez,johnny.s@example.com,818-555-3333
```

*   The application correctly associates the first `Email` and `Cellphone` columns with `DOM 1`, the second set with `DOM 2`, and so on.
*   You can leave fields blank (as shown for `DOM 2` in the Lancaster example) if the information is not available.

---

*This application was built to be a simple, offline-first utility for easy access to directory information.*