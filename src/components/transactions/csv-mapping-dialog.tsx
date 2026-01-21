'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ColumnMapping } from '@/lib/utils/csv-parser';

interface CSVMappingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  headers: string[];
  sampleRows: Record<string, string>[];
  suggestedMapping: Partial<ColumnMapping> | null;
  onConfirm: (mapping: ColumnMapping) => void;
  isLoading?: boolean;
}

const DATE_FORMATS = [
  { value: 'yyyy-MM-dd', label: 'YYYY-MM-DD (2024-01-15)' },
  { value: 'MM/dd/yyyy', label: 'MM/DD/YYYY (01/15/2024)' },
  { value: 'dd/MM/yyyy', label: 'DD/MM/YYYY (15/01/2024)' },
  { value: 'M/d/yyyy', label: 'M/D/YYYY (1/15/2024)' },
  { value: 'MM-dd-yyyy', label: 'MM-DD-YYYY (01-15-2024)' },
];

export function CSVMappingDialog({
  open,
  onOpenChange,
  headers,
  sampleRows,
  suggestedMapping,
  onConfirm,
  isLoading = false,
}: CSVMappingDialogProps) {
  const [dateColumn, setDateColumn] = useState(suggestedMapping?.dateColumn || '');
  const [descriptionColumn, setDescriptionColumn] = useState(
    suggestedMapping?.descriptionColumn || ''
  );
  const [amountColumn, setAmountColumn] = useState(suggestedMapping?.amountColumn || '');
  const [dateFormat, setDateFormat] = useState(suggestedMapping?.dateFormat || 'yyyy-MM-dd');
  const [hasSeparateDebitCredit, setHasSeparateDebitCredit] = useState(
    suggestedMapping?.hasSeparateDebitCredit || false
  );
  const [debitColumn, setDebitColumn] = useState(suggestedMapping?.debitColumn || '');
  const [creditColumn, setCreditColumn] = useState(suggestedMapping?.creditColumn || '');

  // Update state when suggested mapping changes
  useState(() => {
    if (suggestedMapping) {
      setDateColumn(suggestedMapping.dateColumn || '');
      setDescriptionColumn(suggestedMapping.descriptionColumn || '');
      setAmountColumn(suggestedMapping.amountColumn || '');
      setDateFormat(suggestedMapping.dateFormat || 'yyyy-MM-dd');
      setHasSeparateDebitCredit(suggestedMapping.hasSeparateDebitCredit || false);
      setDebitColumn(suggestedMapping.debitColumn || '');
      setCreditColumn(suggestedMapping.creditColumn || '');
    }
  });

  const handleConfirm = () => {
    const mapping: ColumnMapping = {
      dateColumn,
      descriptionColumn,
      amountColumn,
      dateFormat,
      hasSeparateDebitCredit,
      debitColumn: hasSeparateDebitCredit ? debitColumn : undefined,
      creditColumn: hasSeparateDebitCredit ? creditColumn : undefined,
    };
    onConfirm(mapping);
  };

  const isValid =
    dateColumn &&
    descriptionColumn &&
    (hasSeparateDebitCredit ? debitColumn && creditColumn : amountColumn);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Map CSV Columns</DialogTitle>
          <DialogDescription>
            Match your CSV columns to the required fields. We&apos;ve suggested some mappings based
            on your column names.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          {/* Column Mapping */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="date-column">Date Column</Label>
              <Select value={dateColumn} onValueChange={setDateColumn}>
                <SelectTrigger id="date-column">
                  <SelectValue placeholder="Select column" />
                </SelectTrigger>
                <SelectContent>
                  {headers.map((header) => (
                    <SelectItem key={header} value={header}>
                      {header}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date-format">Date Format</Label>
              <Select value={dateFormat} onValueChange={setDateFormat}>
                <SelectTrigger id="date-format">
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  {DATE_FORMATS.map((format) => (
                    <SelectItem key={format.value} value={format.value}>
                      {format.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description-column">Description Column</Label>
              <Select value={descriptionColumn} onValueChange={setDescriptionColumn}>
                <SelectTrigger id="description-column">
                  <SelectValue placeholder="Select column" />
                </SelectTrigger>
                <SelectContent>
                  {headers.map((header) => (
                    <SelectItem key={header} value={header}>
                      {header}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="separate-columns">Separate Debit/Credit Columns</Label>
                <Switch
                  id="separate-columns"
                  checked={hasSeparateDebitCredit}
                  onCheckedChange={setHasSeparateDebitCredit}
                />
              </div>
            </div>
          </div>

          {/* Amount columns */}
          {hasSeparateDebitCredit ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="debit-column">Debit/Withdrawal Column</Label>
                <Select value={debitColumn} onValueChange={setDebitColumn}>
                  <SelectTrigger id="debit-column">
                    <SelectValue placeholder="Select column" />
                  </SelectTrigger>
                  <SelectContent>
                    {headers.map((header) => (
                      <SelectItem key={header} value={header}>
                        {header}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="credit-column">Credit/Deposit Column</Label>
                <Select value={creditColumn} onValueChange={setCreditColumn}>
                  <SelectTrigger id="credit-column">
                    <SelectValue placeholder="Select column" />
                  </SelectTrigger>
                  <SelectContent>
                    {headers.map((header) => (
                      <SelectItem key={header} value={header}>
                        {header}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="amount-column">Amount Column</Label>
              <Select value={amountColumn} onValueChange={setAmountColumn}>
                <SelectTrigger id="amount-column" className="sm:w-1/2">
                  <SelectValue placeholder="Select column" />
                </SelectTrigger>
                <SelectContent>
                  {headers.map((header) => (
                    <SelectItem key={header} value={header}>
                      {header}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Negative values will be treated as expenses, positive as income
              </p>
            </div>
          )}

          {/* Preview */}
          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="max-h-48 overflow-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    {headers.map((header) => (
                      <TableHead key={header} className="whitespace-nowrap">
                        {header}
                        {header === dateColumn && (
                          <Badge variant="secondary" className="ml-2">
                            Date
                          </Badge>
                        )}
                        {header === descriptionColumn && (
                          <Badge variant="secondary" className="ml-2">
                            Desc
                          </Badge>
                        )}
                        {header === amountColumn && !hasSeparateDebitCredit && (
                          <Badge variant="secondary" className="ml-2">
                            Amount
                          </Badge>
                        )}
                        {header === debitColumn && hasSeparateDebitCredit && (
                          <Badge variant="destructive" className="ml-2">
                            Debit
                          </Badge>
                        )}
                        {header === creditColumn && hasSeparateDebitCredit && (
                          <Badge variant="default" className="ml-2">
                            Credit
                          </Badge>
                        )}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sampleRows.slice(0, 5).map((row, i) => (
                    <TableRow key={i}>
                      {headers.map((header) => (
                        <TableCell key={header} className="whitespace-nowrap">
                          {row[header]}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={!isValid || isLoading}>
            {isLoading ? 'Importing...' : 'Import Transactions'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
