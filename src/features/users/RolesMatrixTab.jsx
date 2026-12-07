import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid2,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleOutline from '@mui/icons-material/CheckCircleOutline';
import { organizationService } from '../../services/organizationService';
import { parseApiError } from '../../utils/errorParser';
import { ROLE_COLORS } from '../../utils/roles';

export function RolesMatrixTab({ currentRole }) {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadRoles = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await organizationService.listRoles();
        if (active) {
          setRoles(data);
        }
      } catch (err) {
        if (active) {
          setError(parseApiError(err, 'Failed to load role definitions').message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    loadRoles();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  return (
    <Grid2 container spacing={2.5}>
      {roles.map((item) => {
        const isCurrent = item.role === currentRole;
        return (
          <Grid2 key={item.role} size={{ xs: 12, md: 6 }}>
            <Card
              variant="outlined"
              sx={{
                height: '100%',
                borderColor: isCurrent ? 'primary.main' : 'divider',
                borderWidth: isCurrent ? 2 : 1,
              }}
            >
              <CardContent>
                <Stack spacing={1.5}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="h6" fontWeight={700}>
                        {item.label}
                      </Typography>
                      <Chip
                        label={item.role}
                        size="small"
                        color={ROLE_COLORS[item.role] || 'default'}
                      />
                    </Stack>
                    {isCurrent && (
                      <Chip label="Your Role" size="small" color="primary" variant="outlined" />
                    )}
                  </Stack>

                  <Typography variant="body2" color="text.secondary">
                    {item.description}
                  </Typography>

                  <List dense disablePadding>
                    {item.permissions.map((perm) => (
                      <ListItem key={perm} disableGutters sx={{ py: 0.25 }}>
                        <ListItemIcon sx={{ minWidth: 28, color: 'success.main' }}>
                          <CheckCircleOutline fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={perm}
                          primaryTypographyProps={{ variant: 'body2' }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Stack>
              </CardContent>
            </Card>
          </Grid2>
        );
      })}
    </Grid2>
  );
}
