import { test, expect } from '@playwright/test';

test.describe('Bank Statements Management', () => {
  test.describe('Statements Page (Unauthenticated)', () => {
    test('T053: should redirect to login when accessing statements without auth', async ({ page }) => {
      await page.goto('/dashboard/statements');
      await expect(page).toHaveURL('/login');
    });
  });

  // Note: The following tests require an authenticated user session
  test.describe('Statements Page (Authenticated)', () => {
    // To run authenticated tests, uncomment and implement the auth fixture
    // test.use({ storageState: 'tests/.auth/user.json' });

    test.skip('T054: should display statements page with upload area', async ({ page }) => {
      await page.goto('/dashboard/statements');

      // Verify page header
      await expect(page.getByRole('heading', { name: 'Bank Statements' })).toBeVisible();
      await expect(page.getByText('Import transactions from bank statements or CSV exports')).toBeVisible();

      // Verify upload area
      await expect(page.getByText('Drop your bank statements here')).toBeVisible();
      await expect(page.getByRole('button', { name: /browse files/i })).toBeVisible();
    });

    test.skip('should show PDF and CSV upload options', async ({ page }) => {
      await page.goto('/dashboard/statements');

      // Verify both upload options are displayed
      await expect(page.getByText('PDF / Image')).toBeVisible();
      await expect(page.getByText('CSV Export')).toBeVisible();
    });

    test.skip('should show empty state when no transactions exist', async ({ page }) => {
      await page.goto('/dashboard/statements');

      // If no transactions, should show empty state message
      const emptyState = page.getByText('No transactions yet. Import your first bank statement above.');
      // This may not be visible if user has transactions
    });
  });

  test.describe('PDF Statement Upload', () => {
    test.skip('T055: should upload PDF statement and show extracted transactions', async ({ page }) => {
      await page.goto('/dashboard/statements');

      // Find file input element
      const fileInput = page.locator('input[type="file"]');
      await expect(fileInput).toBeAttached();

      // Upload a test PDF
      // await fileInput.setInputFiles('tests/fixtures/test-statement.pdf');

      // Should show processing
      // await expect(page.getByText(/processing/i)).toBeVisible();

      // After extraction, should show transactions
      // await expect(page.getByText('Transactions')).toBeVisible();
    });

    test.skip('should show extracted transaction details', async ({ page }) => {
      // After uploading a statement, verify transaction list shows:
      // - Transaction date
      // - Description
      // - Amount (with correct sign)
      // - Category badge
    });
  });

  test.describe('CSV Import Flow', () => {
    test.skip('should open column mapping dialog for CSV upload', async ({ page }) => {
      await page.goto('/dashboard/statements');

      // Upload a CSV file
      // This should trigger the mapping dialog
      // await expect(page.getByRole('dialog')).toBeVisible();
      // await expect(page.getByText('Map CSV Columns')).toBeVisible();
    });

    test.skip('should show suggested column mappings', async ({ page }) => {
      // After uploading CSV, verify suggested mappings are displayed
      // await expect(page.getByLabel('Date Column')).toHaveValue(/date/i);
      // await expect(page.getByLabel('Description Column')).toHaveValue(/description/i);
    });

    test.skip('should allow manual column selection', async ({ page }) => {
      // Test selecting different columns manually
      // await page.getByLabel('Date Column').click();
      // await page.getByRole('option', { name: 'Transaction Date' }).click();
    });

    test.skip('should show preview of mapped data', async ({ page }) => {
      // Verify preview table shows sample rows with selected columns highlighted
    });

    test.skip('should import transactions with confirmed mapping', async ({ page }) => {
      // Click import button
      // await page.getByRole('button', { name: 'Import Transactions' }).click();

      // Should show success message
      // await expect(page.getByText(/imported/i)).toBeVisible();

      // Dialog should close
      // await expect(page.getByRole('dialog')).not.toBeVisible();
    });

    test.skip('should auto-categorize imported transactions', async ({ page }) => {
      // After import, verify transactions have categories assigned
      // based on description matching
    });
  });

  test.describe('Transaction List', () => {
    test.skip('should display transaction list with summary stats', async ({ page }) => {
      await page.goto('/dashboard/statements');

      // Verify summary cards are displayed
      // await expect(page.getByText('Total Expenses')).toBeVisible();
      // await expect(page.getByText('Total Income')).toBeVisible();
      // await expect(page.getByText('Net Amount')).toBeVisible();
      // await expect(page.getByText('Match Status')).toBeVisible();
    });

    test.skip('should show correct expense/income totals', async ({ page }) => {
      // Verify calculations are correct
    });

    test.skip('should display transactions in table format', async ({ page }) => {
      // Verify table headers
      // await expect(page.getByRole('columnheader', { name: 'Date' })).toBeVisible();
      // await expect(page.getByRole('columnheader', { name: 'Description' })).toBeVisible();
      // await expect(page.getByRole('columnheader', { name: 'Category' })).toBeVisible();
      // await expect(page.getByRole('columnheader', { name: 'Amount' })).toBeVisible();
    });

    test.skip('should color-code amounts by type', async ({ page }) => {
      // Expenses should be red, income should be green
    });

    test.skip('should show match status badges', async ({ page }) => {
      // Verify matched/unmatched badges are displayed
    });
  });

  test.describe('Transaction Editing', () => {
    test.skip('should allow editing transaction category', async ({ page }) => {
      // Click on a transaction row
      // Select new category
      // Verify change is saved
    });

    test.skip('should allow adding notes to transaction', async ({ page }) => {
      // Add notes to a transaction
      // Verify notes are saved and displayed
    });
  });

  test.describe('Transaction Deletion', () => {
    test.skip('should allow deleting individual transactions', async ({ page }) => {
      // Click delete button
      // Confirm deletion
      // Verify transaction is removed from list
    });

    test.skip('should allow bulk deletion of transactions', async ({ page }) => {
      // Select multiple transactions
      // Delete all selected
      // Verify all are removed
    });
  });
});

test.describe.configure({ mode: 'serial' });
