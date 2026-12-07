import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import { categoryService } from '../../services/categoryService';
import { useToast } from '../../hooks/useToast';
import { parseApiError } from '../../utils/errorParser';

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(120, 'Category name must not exceed 120 characters'),
  description: z.string().trim().max(2000, 'Description must not exceed 2000 characters'),
  parentId: z.string(),
  active: z.boolean(),
});

export function CategoryFormDialog({ open, category, categoryOptions, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const isEdit = Boolean(category);

  const availableParents = (categoryOptions || []).filter((opt) => opt.id !== category?.id);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      description: '',
      parentId: '',
      active: true,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: category?.name || '',
        description: category?.description || '',
        parentId: category?.parentId || '',
        active: category ? Boolean(category.active) : true,
      });
      setServerError('');
    }
  }, [open, category, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      name: values.name,
      description: values.description || null,
      parentId: values.parentId || null,
      active: values.active,
    };

    try {
      const saved = isEdit
        ? await categoryService.updateCategory(category.id, payload)
        : await categoryService.createCategory(payload);
      toast.success(isEdit ? `Updated category "${saved.name}"` : `Created category "${saved.name}"`);
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error, 'Failed to save category');
      setServerError(parsed.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogTitle fontWeight={700}>
          {isEdit ? 'Edit Category' : 'Create Category'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            <TextField
              label="Category Name"
              fullWidth
              required
              autoFocus
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
              {...register('name')}
            />

            <Controller
              name="parentId"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Parent Category (optional)"
                  fullWidth
                >
                  <MenuItem value="">None (Top-level category)</MenuItem>
                  {availableParents.map((opt) => (
                    <MenuItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />

            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              error={Boolean(errors.description)}
              helperText={errors.description?.message}
              {...register('description')}
            />

            <Controller
              name="active"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Switch
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  }
                  label="Category is active"
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} color="inherit" disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Category'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
