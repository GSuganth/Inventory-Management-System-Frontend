import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AssessmentOutlined from '@mui/icons-material/AssessmentOutlined';
import Inventory2Outlined from '@mui/icons-material/Inventory2Outlined';
import MonetizationOnOutlined from '@mui/icons-material/MonetizationOnOutlined';
import PendingActionsOutlined from '@mui/icons-material/PendingActionsOutlined';
import PointOfSaleOutlined from '@mui/icons-material/PointOfSaleOutlined';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';
import { warehouseService } from '../services/warehouseService';
import { parseApiError } from '../utils/errorParser';

function formatMoney(amount, currency) {
  const numeric = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 2,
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

export function DashboardPage() {
  const { activeOrganization } = useAuth();
  const currency = activeOrganization?.baseCurrency || 'USD';
  const defaultRange = getDefaultDateRange();

  const [fromDate, setFromDate] = useState(defaultRange.fromDate);
  const [toDate, setToDate] = useState(defaultRange.toDate);
  const [warehouseId, setWarehouseId] = useState('');
  const [warehouses, setWarehouses] = useState([]);
  const [distributionView, setDistributionView] = useState('category');

  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [distribution, setDistribution] = useState({ byWarehouse: [], byCategory: [] });
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [recentMovements, setRecentMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    warehouseService
      .listOptions()
      .then((data) => {
        if (active) setWarehouses(data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rangeParams = {
        ...(fromDate ? { fromDate } : {}),
        ...(toDate ? { toDate } : {}),
        ...(warehouseId ? { warehouseId } : {}),
      };
      const whParams = warehouseId ? { warehouseId } : {};

      const [sumData, trendData, distData, lowData, movData] = await Promise.all([
        dashboardService.getSummary(rangeParams),
        dashboardService.getTrends(rangeParams),
        dashboardService.getStockDistribution(whParams),
        dashboardService.getLowStockAlerts({ ...whParams, limit: 8 }),
        dashboardService.getRecentMovements({ ...whParams, limit: 8 }),
      ]);

      setSummary(sumData);
      setTrends(trendData || []);
      setDistribution(distData || { byWarehouse: [], byCategory: [] });
      setLowStockAlerts(lowData || []);
      setRecentMovements(movData || []);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load dashboard metrics').message);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, warehouseId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpiCards = [
    {
      label: 'Active Products',
      value: summary?.totalActiveProducts ?? 0,
      sublabel: `${summary?.totalUnitsOnHand ?? 0} total units on hand`,
      icon: <Inventory2Outlined color="primary" />,
    },
    {
      label: 'Inventory Valuation',
      value: formatMoney(summary?.totalInventoryValuation ?? 0, currency),
      sublabel: 'Cost value across stock',
      icon: <MonetizationOnOutlined color="success" />,
    },
    {
      label: 'Low-Stock Items',
      value: summary?.lowStockItemCount ?? 0,
      sublabel: 'At or below reorder level',
      icon: <WarningAmberOutlined color="warning" />,
    },
    {
      label: 'Sales Revenue',
      value: formatMoney(summary?.totalSalesRevenue ?? 0, currency),
      sublabel: 'Confirmed & fulfilled orders',
      icon: <PointOfSaleOutlined color="primary" />,
    },
    {
      label: 'Purchase Spend',
      value: formatMoney(summary?.totalPurchaseSpend ?? 0, currency),
      sublabel: 'Ordered & received POs',
      icon: <ShoppingCartOutlined color="secondary" />,
    },
    {
      label: 'Pending Orders',
      value: summary?.pendingOrdersCount ?? 0,
      sublabel: `${summary?.pendingSalesOrders ?? 0} sales · ${summary?.pendingPurchaseOrders ?? 0} purchases`,
      icon: <PendingActionsOutlined color="info" />,
    },
  ];

  const distributionData =
    distributionView === 'warehouse' ? distribution.byWarehouse : distribution.byCategory;

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
        gap={2}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            {activeOrganization?.name || 'Workspace'} Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Live inventory valuation, order trends, low-stock alerts, and stock activity.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} flexWrap="wrap" alignItems="center">
          <TextField
            size="small"
            label="From"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            sx={{ width: 150 }}
          />
          <TextField
            size="small"
            label="To"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            sx={{ width: 150 }}
          />
          <TextField
            select
            size="small"
            label="Warehouse"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">All Warehouses</MenuItem>
            {warehouses.map((wh) => (
              <MenuItem key={wh.id} value={wh.id}>
                {wh.code} — {wh.name}
              </MenuItem>
            ))}
          </TextField>
          <Button
            component={RouterLink}
            to="/reports"
            variant="outlined"
            startIcon={<AssessmentOutlined />}
          >
            Reports
          </Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Grid2 container spacing={2}>
        {kpiCards.map((card) => (
          <Grid2 key={card.label} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Paper elevation={0} variant="outlined" sx={{ p: 2.5, height: '100%' }}>
              {loading ? (
                <Stack spacing={1}>
                  <Skeleton width="45%" height={20} />
                  <Skeleton width="65%" height={36} />
                  <Skeleton width="55%" height={18} />
                </Stack>
              ) : (
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      {card.label.toUpperCase()}
                    </Typography>
                    <Typography variant="h5" fontWeight={700} sx={{ my: 0.5 }}>
                      {card.value}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {card.sublabel}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: 2,
                      bgcolor: 'action.hover',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {card.icon}
                  </Box>
                </Stack>
              )}
            </Paper>
          </Grid2>
        ))}
      </Grid2>

      <Grid2 container spacing={2.5}>
        <Grid2 size={{ xs: 12, lg: 7 }}>
          <Paper elevation={0} variant="outlined" sx={{ p: 2.5, height: '100%' }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
              Sales vs. Purchases Trend
            </Typography>
            {loading ? (
              <Skeleton variant="rectangular" height={290} sx={{ borderRadius: 2 }} />
            ) : trends.length === 0 ? (
              <Box sx={{ py: 10, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No order trend data available for this date range.
                </Typography>
              </Box>
            ) : (
              <ResponsiveContainer width="100%" height={290}>
                <AreaChart data={trends} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(val) => String(val).slice(5)}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <RechartsTooltip
                    formatter={(value, name) => [
                      formatMoney(value, currency),
                      name === 'salesRevenue' ? 'Sales Revenue' : 'Purchase Spend',
                    ]}
                  />
                  <Legend
                    formatter={(value) =>
                      value === 'salesRevenue' ? 'Sales Revenue' : 'Purchase Spend'
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="salesRevenue"
                    stroke="#1d4ed8"
                    fill="#93c5fd"
                    fillOpacity={0.35}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="purchaseSpend"
                    stroke="#0f766e"
                    fill="#99f6e4"
                    fillOpacity={0.35}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Paper>
        </Grid2>

        <Grid2 size={{ xs: 12, lg: 5 }}>
          <Paper elevation={0} variant="outlined" sx={{ p: 2.5, height: '100%' }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 2 }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                Stock Valuation
              </Typography>
              <ToggleButtonGroup
                size="small"
                exclusive
                value={distributionView}
                onChange={(_, val) => {
                  if (val) setDistributionView(val);
                }}
              >
                <ToggleButton value="category">By Category</ToggleButton>
                <ToggleButton value="warehouse">By Warehouse</ToggleButton>
              </ToggleButtonGroup>
            </Stack>

            {loading ? (
              <Skeleton variant="rectangular" height={290} sx={{ borderRadius: 2 }} />
            ) : distributionData.length === 0 ? (
              <Box sx={{ py: 10, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No inventory stock recorded yet.
                </Typography>
              </Box>
            ) : (
              <ResponsiveContainer width="100%" height={290}>
                <BarChart data={distributionData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <RechartsTooltip
                    formatter={(value) => [formatMoney(value, currency), 'Valuation']}
                  />
                  <Bar dataKey="valuation" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Paper>
        </Grid2>
      </Grid2>

      <Grid2 container spacing={2.5}>
        <Grid2 size={{ xs: 12, lg: 6 }}>
          <Paper elevation={0} variant="outlined" sx={{ p: 2.5, height: '100%' }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 1.5 }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                Low-Stock Alerts
              </Typography>
              <Button component={RouterLink} to="/inventory" size="small">
                Manage Stock
              </Button>
            </Stack>

            {loading ? (
              <Skeleton variant="rectangular" height={220} sx={{ borderRadius: 2 }} />
            ) : lowStockAlerts.length === 0 ? (
              <Box sx={{ py: 5, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  All warehouse inventory levels are above reorder thresholds.
                </Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Product</TableCell>
                      <TableCell>Warehouse</TableCell>
                      <TableCell align="right">On Hand</TableCell>
                      <TableCell align="right">Reorder At</TableCell>
                      <TableCell align="right">Shortfall</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {lowStockAlerts.map((item) => (
                      <TableRow key={item.inventoryId} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {item.productName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                            {item.productSku}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={item.warehouseCode} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell align="right">{item.quantityOnHand}</TableCell>
                        <TableCell align="right">{item.reorderLevel}</TableCell>
                        <TableCell align="right">
                          <Chip
                            label={item.quantityOnHand === 0 ? 'Out of Stock' : `-${item.shortfall}`}
                            size="small"
                            color={item.quantityOnHand === 0 ? 'error' : 'warning'}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Grid2>

        <Grid2 size={{ xs: 12, lg: 6 }}>
          <Paper elevation={0} variant="outlined" sx={{ p: 2.5, height: '100%' }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              sx={{ mb: 1.5 }}
            >
              <Typography variant="subtitle1" fontWeight={700}>
                Recent Stock Movements
              </Typography>
              <Button component={RouterLink} to="/inventory" size="small">
                Full Ledger
              </Button>
            </Stack>

            {loading ? (
              <Skeleton variant="rectangular" height={220} sx={{ borderRadius: 2 }} />
            ) : recentMovements.length === 0 ? (
              <Box sx={{ py: 5, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No stock movements recorded yet.
                </Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Product</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell align="right">Change</TableCell>
                      <TableCell>By</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentMovements.map((mov) => (
                      <TableRow key={mov.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {mov.productName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" fontFamily="monospace">
                            {mov.warehouseCode} · {mov.productSku}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip label={mov.movementType} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell align="right">
                          <Typography
                            variant="body2"
                            fontWeight={700}
                            color={mov.quantityDelta > 0 ? 'success.main' : 'error.main'}
                          >
                            {mov.quantityDelta > 0 ? `+${mov.quantityDelta}` : mov.quantityDelta}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {mov.performedByName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(mov.createdAt).toLocaleDateString()}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Grid2>
      </Grid2>
    </Stack>
  );
}
