import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Box,
  Typography,
  Alert,
  CircularProgress
} from '@mui/material';

import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';

import { galleryAPI } from '../../api';
import { uploadErrorMessage, validateImage } from './imageUpload';

const GalleryAdmin = () => {
  const navigate = useNavigate();

  const [galleryItems, setGalleryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'general',
    image: null
  });

  useEffect(() => {
    fetchGalleryItems();
  }, []);

  // ================= FETCH =================
  const fetchGalleryItems = async () => {
    setError('');
    try {
      const res = await galleryAPI.getAll();
      setGalleryItems(res.data);
    } catch (err) {
      setError('Failed to fetch gallery items');
    } finally {
      setLoading(false);
    }
  };

  // ================= OPEN DIALOG =================
  const handleOpenDialog = (item = null) => {
    setSaveError('');
    if (item) {
      setEditingItem(item);
      setFormData({
        title: item.title,
        description: item.description || '',
        category: item.category,
        image: null
      });
    } else {
      setEditingItem(null);
      setFormData({
        title: '',
        description: '',
        category: 'general',
        image: null
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingItem(null);
    setFormData({
      title: '',
      description: '',
      category: 'general',
      image: null
    });
  };

  // ================= FORM HANDLERS =================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setFormData(prev => ({ ...prev, image: e.target.files[0] }));
    setSaveError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const title = formData.title.trim();
    const message = validateImage(formData.image);
    if (!title || (!editingItem && !formData.image) || message) {
      setSaveError(message || (!title ? 'Enter a title.' : 'Choose an image to add to the gallery.'));
      return;
    }

    setSaving(true);
    setSaveError('');
    try {
      const data = new FormData();
      data.append('title', title);
      data.append('description', formData.description);
      data.append('category', formData.category);
      if (formData.image) data.append('image', formData.image);

      const response = editingItem
        ? await galleryAPI.update(editingItem._id, data)
        : await galleryAPI.create(data);
      if (response.data?.success === false) {
        setSaveError(response.data.message || 'Failed to save gallery item.');
        return;
      }

      handleCloseDialog();
      await fetchGalleryItems();
    } catch (err) {
      setSaveError(uploadErrorMessage(err, 'Failed to save gallery item.'));
    } finally {
      setSaving(false);
    }
  };

  // ================= DELETE =================
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this image?')) return;
    try {
      await galleryAPI.delete(id);
      fetchGalleryItems();
    } catch (err) {
      setError(uploadErrorMessage(err, 'Failed to delete gallery item.'));
    }
  };

  // ================= LOADING =================
  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Container>
    );
  }

  // ================= UI =================
  return (
    <Container maxWidth="lg">
      {/* 🔙 BACK TO DASHBOARD */}
      <Button
        startIcon={<ArrowBackIcon />}
        sx={{ mt: 3 }}
        onClick={() => navigate('/admin')}
      >
        Back to Dashboard
      </Button>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4, mb: 3 }}>
        <Typography variant="h4" fontWeight={600}>
          Gallery Management
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} disabled={saving} onClick={() => handleOpenDialog()}>
          Add New
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Image</TableCell>
              <TableCell>Title</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Date Added</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {galleryItems.map(item => (
              <TableRow key={item._id}>
                <TableCell>
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    style={{
                      width: 100,
                      height: 100,
                      objectFit: 'cover',
                      borderRadius: 8
                    }}
                  />
                </TableCell>
                <TableCell>{item.title}</TableCell>
                <TableCell>{item.category}</TableCell>
                <TableCell>
                  {new Date(item.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell align="center">
                  <IconButton aria-label="Edit gallery item" disabled={saving} onClick={() => handleOpenDialog(item)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton aria-label="Delete gallery item" color="error" disabled={saving} onClick={() => handleDelete(item._id)}>
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* ================= DIALOG ================= */}
      <Dialog
        open={openDialog}
        onClose={saving ? undefined : handleCloseDialog}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { component: 'form', onSubmit: handleSubmit } }}
      >
        <DialogTitle>
          {editingItem ? 'Edit Gallery Item' : 'Add Gallery Item'}
        </DialogTitle>

        <DialogContent>
          {saveError && <Alert severity="error" sx={{ mb: 1 }}>{saveError}</Alert>}
          <TextField
            fullWidth
            label="Title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            margin="normal"
            required
            disabled={saving}
          />

          <TextField
            fullWidth
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            margin="normal"
            multiline
            rows={3}
            disabled={saving}
          />

          <FormControl fullWidth margin="normal">
            <InputLabel>Category</InputLabel>
            <Select
              name="category"
              value={formData.category}
              onChange={handleChange}
              label="Category"
              disabled={saving}
            >
              <MenuItem value="events">Events</MenuItem>
              <MenuItem value="activities">Activities</MenuItem>
              <MenuItem value="general">General</MenuItem>
            </Select>
          </FormControl>

          <Button
            variant="outlined"
            component="label"
            fullWidth
            disabled={saving}
            sx={{ mt: 2 }}
          >
            Upload Image
            <input
              type="file"
              hidden
              accept="image/*"
              disabled={saving}
              onChange={handleFileChange}
            />
          </Button>

          {formData.image && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Selected: {formData.image.name}
            </Typography>
          )}
        </DialogContent>

        <DialogActions>
          <Button disabled={saving} onClick={handleCloseDialog}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving...' : editingItem ? 'Update' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default GalleryAdmin;
