import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid2,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import DownloadOutlined from '@mui/icons-material/DownloadOutlined';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../hooks/useAuth';
import { categoryService } from '../../services/categoryService';
import { reportService } from '../../services/reportService';
import { warehouseService } from '../../services/warehouseService';
import { exportToCsv } from '../../utils/csvExport';
import { parseApiError } from '../../utils/errorParser';

function formatMoney(amount, currency) {
  const numeric = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD',
    }).format(numeric);
  } catch {
    return `${currency || 'USD'} ${numeric.toFixed(2)}`;
  }
}

function getDefaultDateRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 29);
  return {
    fromDate: start.toISOString().slice(0, 10),
    toDate: end.toISOString().slice(0, 10),
  };
}

export function ReportsPage() {
  const { activeOrganization } = useAuth();
  const currency = activeOrganization?.baseCurrency || 'USD';
  const defaultRange = getDefaultDateRange();

  const [tab, setTab] = useState(0);
  const [fromDate, setFromDate] = useState(defaultRange.fromDate);
  const [toDate, setToDate] = useState(defaultRange.toDate);
  const [warehouseId, setWarehouseId] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const [warehouses, setWarehouses] = useState([]);
  const [categories, setCategories] = useState([]);

  const [valuationReport, setValuationReport] = useState(null);
  const [lowStockReport, setLowStockReport] = useState(null);
  const [salesPurchaseReport, setSalesPurchaseReport] = useState(null);
  const [topProductsReport, setTopProductsReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([warehouseService.listOptions(), categoryService.listOptions()])
      .then(([whData, catData]) => {
        if (!active) return;
        setWarehouses(whData || []);
        setCategories(catData || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadActiveReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const commonFilter = {
        ...(warehouseId ? { warehouseId } : {}),
        ...(categoryId ? { categoryId } : {}),
      };
      const dateFilter = {
        ...(fromDate ? { fromDate } : {}),
        ...(toDate ? { toDate } : {}),
      };

      if (tab === 0) {
        const data = await reportService.getInventoryValuation(commonFilter);
        setValuationReport(data);
      } else if (tab === 1) {
        const data = await reportService.getLowStockReport(commonFilter);
        setLowStockReport(data);
      } else if (tab === 2) {
        const data = await reportService.getSalesPurchaseSummary({
          ...dateFilter,
          ...(warehouseId ? { warehouseId } : {}),
        });
        setSalesPurchaseReport(data);
      } else if (tab === 3) {
        const data = await reportService.getTopSellingProducts({
          ...dateFilter,
          ...commonFilter,
          limit: 25,
        });
        setTopProductsReport(data);
      }
    } catch (err) {
      setError(parseApiError(err, 'Failed to generate report').message);
    } finally {
      setLoading(false);
    }
  }, [tab, fromDate, toDate, warehouseId, categoryId]);

  useEffect(() => {
    loadActiveReport();
  }, [loadActiveReport]);

  const handleExportCsv = () => {
    if (tab === 0 && valuationReport?.items?.length) {
      exportToCsv(
        'inventory-valuation-report.csv',
        [
          { label: 'Warehouse Code', key: 'warehouseCode' },
          { label: 'Warehouse Name', key: 'warehouseName' },
          { label: 'SKU', key: 'productSku' },
          { label: 'Product Name', key: 'productName' },
          { label: 'Category', key: 'categoryName' },
          { label: 'Unit', key: 'unitOfMeasure' },
          { label: 'On Hand', key: 'quantityOnHand' },
          { label: 'Reserved', key: 'quantityReserved' },
          { label: 'Available', key: 'availableQuantity' },
          { label: 'Unit Cost', key: 'unitCost' },
          { label: 'Selling Price', key: 'sellingPrice' },
          { label: 'Cost Valuation', key: 'costValuation' },
          { label: 'Retail Valuation', key: 'retailValuation' },
        ],
        valuationReport.items
      );
    } else if (tab === 1 && lowStockReport?.items?.length) {
      exportToCsv(
        'low-stock-reorder-report.csv',
        [
          { label: 'Warehouse Code', key: 'warehouseCode' },
          { label: 'SKU', key: 'productSku' },
          { label: 'Product Name', key: 'productName' },
          { label: 'Category', key: 'categoryName' },
          { label: 'On Hand', key: 'quantityOnHand' },
          { label: 'Reorder Level', key: 'reorderLevel' },
          { label: 'Shortfall', key: 'shortfall' },
          { label: 'Unit Cost', key: 'unitCost' },
          { label: 'Est Restock Cost', key: 'estimatedRestockCost' },
        ],
        lowStockReport.items
      );
    } else if (tab === 2 && salesPurchaseReport?.dailyTrend?.length) {
      exportToCsv(
        'sales-purchase-summary.csv',
        [
          { label: 'Date', key: 'date' },
          { label: 'Sales Orders', key: 'salesOrderCount' },
          { label: 'Sales Revenue', key: 'salesRevenue' },
          { label: 'Purchase Orders', key: 'purchaseOrderCount' },
          { label: 'Purchase Spend', key: 'purchaseSpend' },
        ],
        salesPurchaseReport.dailyTrend
      );
    } else if (tab === 3 && topProductsReport?.items?.length) {
      exportToCsv(
        'top-selling-products.csv',
        [
          { label: 'SKU', key: 'productSku' },
          { label: 'Product Name', key: 'productName' },
          { label: 'Category', key: 'categoryName' },
          { label: 'Orders', key: 'orderCount' },
          { label: 'Qty Ordered', key: 'totalQuantityOrdered' },
          { label: 'Qty Fulfilled', key: 'totalQuantityFulfilled' },
          { label: 'Total Revenue', key: 'totalRevenue' },
        ],
        topProductsReport.items
      );
    }
  };

  const canExport =
    (tab === 0 && (valuationReport?.items?.length || 0) > 0) ||
    (tab === 1 && (lowStockReport?.items?.length || 0) > 0) ||
    (tab === 2 && (salesPurchaseReport?.dailyTrend?.length || 0) > 0) ||
    (tab === 3 && (topProductsReport?.items?.length || 0) > 0);

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        gap={2}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Analytics & Reports
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Filter valuation, low-stock shortfalls, order summaries, and top-selling products.
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<DownloadOutlined />}
          disabled={loading || !canExport}
          onClick={handleExportCsv}
        >
          Export CSV
        </Button>
      </Stack>

      <Paper elevation={0} variant="outlined" sx={{ p: 2.5 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} flexWrap="wrap">
          <TextField
            select
            size="small"
            label="Warehouse"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            sx={{ minWidth: 190 }}
          >
            <MenuItem value="">All Warehouses</MenuItem>
            {warehouses.map((wh) => (
              <MenuItem key={wh.id} value={wh.id}>
                {wh.code} — {wh.name}
              </MenuItem>
            ))}
          </TextField>

          {tab !== 2 && (
            <TextField
              select
              size="small"
              label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              sx={{ minWidth: 190 }}
            >
              <MenuItem value="">All Categories</MenuItem>
              {categories.map((cat) => (
                <MenuItem key={cat.id} value={cat.id}>
                  {cat.name}
                </MenuItem>
              ))}
            </TextField>
          )}

          {(tab === 2 || tab === 3) && (
            <>
              <TextField
                size="small"
                label="From Date"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                sx={{ width: 160 }}
              />
              <TextField
                size="small"
                label="To Date"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                sx={{ width: 160 }}
              />
            </>
          )}
        </Stack>
      </Paper>

      <Paper elevation={0} variant="outlined">
        <Tabs
          value={tab}
          onChange={(_, next) => setTab(next)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}
        >
          <Tab label="Inventory Valuation" />
          <Tab label="Low-Stock / Reorder" />
          <Tab label="Sales & Purchase Summary" />
          <Tab label="Top-Selling Products" />
        </Tabs>

        <Box sx={{ p: 2.5 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Stack spacing={2}>
              <Skeleton variant="rectangular" height={84} sx={{ borderRadius: 2 }} />
              <Skeleton variant="rectangular" height={280} sx={{ borderRadius: 2 }} />
            </Stack>
          ) : (
            <>
              {tab === 0 && valuationReport && (
                <Stack spacing={2.5}>
                  <Grid2 container spacing={2}>
                    <SummaryStat label="Stock Rows" value={valuationReport.totalItems} />
                    <SummaryStat label="Units On Hand" value={valuationReport.totalUnitsOnHand} />
                    <SummaryStat
                      label="Cost Valuation"
                      value={formatMoney(valuationReport.totalCostValuation, currency)}
                    />
                    <SummaryStat
                      label="Retail Valuation"
                      value={formatMoney(valuationReport.totalRetailValuation, currency)}
                    />
                    <SummaryStat
                      label="Potential Margin"
                      value={formatMoney(valuationReport.potentialMargin, currency)}
                    />
                  </Grid2>

                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Warehouse</TableCell>
                          <TableCell>Product</TableCell>
                          <TableCell>Category</TableCell>
                          <TableCell align="right">On Hand</TableCell>
                          <TableCell align="right">Unit Cost</TableCell>
                          <TableCell align="right">Cost Value</TableCell>
                          <TableCell align="right">Retail Value</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {valuationReport.items.length === 0 ? (
                          <EmptyRow colSpan={7} message="No inventory records match these filters." />
                        ) : (
                          valuationReport.items.map((item) => (
                            <TableRow key={item.inventoryId} hover>
                              <TableCell>
                                <Chip label={item.warehouseCode} size="small" variant="outlined" />
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>
                                  {item.productName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                                  {item.productSku}
                                </Typography>
                              </TableCell>
                              <TableCell>{item.categoryName}</TableCell>
                              <TableCell align="right">{item.quantityOnHand}</TableCell>
                              <TableCell align="right">{formatMoney(item.unitCost, currency)}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>
                                {formatMoney(item.costValuation, currency)}
                              </TableCell>
                              <TableCell align="right">
                                {formatMoney(item.retailValuation, currency)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Stack>
              )}

              {tab === 1 && lowStockReport && (
                <Stack spacing={2.5}>
                  <Grid2 container spacing={2}>
                    <SummaryStat label="Low-Stock Alerts" value={lowStockReport.totalAlerts} />
                    <SummaryStat label="Out of Stock" value={lowStockReport.outOfStockCount} />
                  </Grid2>

                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Warehouse</TableCell>
                          <TableCell>Product</TableCell>
                          <TableCell>Category</TableCell>
                          <TableCell align="right">On Hand</TableCell>
                          <TableCell align="right">Reorder Level</TableCell>
                          <TableCell align="right">Shortfall</TableCell>
                          <TableCell align="right">Est. Restock Cost</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {lowStockReport.items.length === 0 ? (
                          <EmptyRow colSpan={7} message="No low-stock items match these filters." />
                        ) : (
                          lowStockReport.items.map((item) => (
                            <TableRow key={item.inventoryId} hover>
                              <TableCell>
                                <Chip label={item.warehouseCode} size="small" variant="outlined" />
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>
                                  {item.productName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                                  {item.productSku}
                                </Typography>
                              </TableCell>
                              <TableCell>{item.categoryName}</TableCell>
                              <TableCell align="right">{item.quantityOnHand}</TableCell>
                              <TableCell align="right">{item.reorderLevel}</TableCell>
                              <TableCell align="right">
                                <Chip
                                  label={item.quantityOnHand === 0 ? 'Out of Stock' : item.shortfall}
                                  size="small"
                                  color={item.quantityOnHand === 0 ? 'error' : 'warning'}
                                />
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>
                                {formatMoney(item.estimatedRestockCost, currency)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Stack>
              )}

              {tab === 2 && salesPurchaseReport && (
                <Stack spacing={3}>
                  <Grid2 container spacing={2}>
                    <SummaryStat label="Sales Orders" value={salesPurchaseReport.totalSalesOrders} />
                    <SummaryStat
                      label="Sales Revenue"
                      value={formatMoney(salesPurchaseReport.totalSalesRevenue, currency)}
                    />
                    <SummaryStat label="Purchase Orders" value={salesPurchaseReport.totalPurchaseOrders} />
                    <SummaryStat
                      label="Purchase Spend"
                      value={formatMoney(salesPurchaseReport.totalPurchaseSpend, currency)}
                    />
                    <SummaryStat
                      label="Net Cash Flow"
                      value={formatMoney(salesPurchaseReport.netCashFlow, currency)}
                    />
                  </Grid2>

                  {salesPurchaseReport.dailyTrend.length > 0 && (
                    <Box sx={{ height: 280 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={salesPurchaseReport.dailyTrend}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="date" tickFormatter={(val) => String(val).slice(5)} />
                          <YAxis />
                          <RechartsTooltip
                            formatter={(value, name) => [
                              formatMoney(value, currency),
                              name === 'salesRevenue' ? 'Sales Revenue' : 'Purchase Spend',
                            ]}
                          />
                          <Legend
                            formatter={(val) =>
                              val === 'salesRevenue' ? 'Sales Revenue' : 'Purchase Spend'
                            }
                          />
                          <Bar dataKey="salesRevenue" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="purchaseSpend" fill="#0f766e" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  )}

                  <Grid2 container spacing={2.5}>
                    <Grid2 size={{ xs: 12, md: 6 }}>
                      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                        Sales Orders by Status
                      </Typography>
                      <StatusBreakdownTable
                        rows={salesPurchaseReport.salesByStatus}
                        currency={currency}
                      />
                    </Grid2>
                    <Grid2 size={{ xs: 12, md: 6 }}>
                      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                        Purchase Orders by Status
                      </Typography>
                      <StatusBreakdownTable
                        rows={salesPurchaseReport.purchasesByStatus}
                        currency={currency}
                      />
                    </Grid2>
                  </Grid2>
                </Stack>
              )}

              {tab === 3 && topProductsReport && (
                <Stack spacing={3}>
                  {topProductsReport.items.length > 0 && (
                    <Box sx={{ height: 280 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={topProductsReport.items.slice(0, 10)}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="productSku" />
                          <YAxis />
                          <RechartsTooltip
                            formatter={(value, name) =>
                              name === 'totalRevenue'
                                ? [formatMoney(value, currency), 'Revenue']
                                : [value, 'Qty Ordered']
                            }
                          />
                          <Legend
                            formatter={(val) =>
                              val === 'totalRevenue' ? 'Total Revenue' : 'Qty Ordered'
                            }
                          />
                          <Bar dataKey="totalRevenue" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  )}

                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Product</TableCell>
                          <TableCell>Category</TableCell>
                          <TableCell align="right">Orders</TableCell>
                          <TableCell align="right">Qty Ordered</TableCell>
                          <TableCell align="right">Qty Fulfilled</TableCell>
                          <TableCell align="right">Total Revenue</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {topProductsReport.items.length === 0 ? (
                          <EmptyRow
                            colSpan={6}
                            message="No confirmed or fulfilled sales recorded in this date range."
                          />
                        ) : (
                          topProductsReport.items.map((item) => (
                            <TableRow key={item.productId} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight={600}>
                                  {item.productName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                                  {item.productSku} · {item.unitOfMeasure}
                                </Typography>
                              </TableCell>
                              <TableCell>{item.categoryName}</TableCell>
                              <TableCell align="right">{item.orderCount}</TableCell>
                              <TableCell align="right">{item.totalQuantityOrdered}</TableCell>
                              <TableCell align="right">{item.totalQuantityFulfilled}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>
                                {formatMoney(item.totalRevenue, currency)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Stack>
              )}
            </>
          )}
        </Box>
      </Paper>
    </Stack>
  );
}

function SummaryStat({ label, value }) {
  return (
    <Grid2 size={{ xs: 6, sm: 4, md: 2.4 }}>
      <Paper variant="outlined" sx={{ p: 1.75 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          {label}
        </Typography>
        <Typography variant="h6" fontWeight={700}>
          {value}
        </Typography>
      </Paper>
    </Grid2>
  );
}

function StatusBreakdownTable({ rows, currency }) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Status</TableCell>
            <TableCell align="right">Orders</TableCell>
            <TableCell align="right">Total Amount</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={3} message="No orders in selected range." />
          ) : (
            rows.map((row) => (
              <TableRow key={row.status}>
                <TableCell>
                  <Chip label={row.status.replace('_', ' ')} size="small" variant="outlined" />
                </TableCell>
                <TableCell align="right">{row.orderCount}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  {formatMoney(row.totalAmount, currency)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function EmptyRow({ colSpan, message }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} align="center" sx={{ py: 4 }}>
        <Typography variant="body2" color="text.secondary">
          {message}
        </Typography>
      </TableCell>
    </TableRow>
  );
}
