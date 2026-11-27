import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Alert from "@mui/material/Alert";
import { blogAPI } from "../../api";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { uploadErrorMessage, validateImage } from "./imageUpload";

const emptyForm = {
  title: "",
  author: "",
  readTime: "",
  excerpt: "",
  content: "",
  image: null,
};

const BlogAdmin = () => {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [editingBlog, setEditingBlog] = useState(null);
  const [notice, setNotice] = useState(null);
  const [preview, setPreview] = useState("");
  const imageInput = useRef(null);
  const formHeading = useRef(null);
  const imageError = validateImage(form.image);
  const coverPreview = form.image ? (imageError ? "" : preview) : editingBlog?.coverImage;

  useEffect(() => {
    loadBlogs();
  }, []);

  useEffect(() => {
    if (!form.image || imageError) return;

    const url = URL.createObjectURL(form.image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [form.image, imageError]);

  const loadBlogs = async () => {
    setLoading(true);
    try {
      const res = await blogAPI.getAll();
      const items = Array.isArray(res.data) ? res.data : res.data.blogs || [];
      setBlogs(items);
      return items;
    } catch (error) {
      console.error("Error loading blogs:", error);
      setNotice({ severity: "error", message: "Failed to load blogs." });
      return null;
    } finally {
      setLoading(false);
    }
  };

  // 🔥 AUTO SLUG GENERATOR
  const generateSlug = (title) => {
    return title
      .toLowerCase()
      .replace(/ /g, "-")
      .replace(/[^\w-]+/g, "");
  };

  // 🔥 HANDLE INPUT
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleImage = (e) => {
    const image = e.target.files[0];
    setForm((current) => ({ ...current, image }));
    setNotice(null);
  };

  const resetForm = () => {
    setEditingBlog(null);
    setForm(emptyForm);
    imageInput.current.value = "";
  };

  const handleEdit = (blog) => {
    setEditingBlog(blog);
    setForm({
      title: blog.title,
      author: blog.author || "",
      readTime: blog.readTime || "",
      excerpt: blog.excerpt || "",
      content: blog.content || "",
      image: null,
    });
    imageInput.current.value = "";
    setNotice(null);
    formHeading.current.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || imageError) return;
    if (!form.title.trim() || !form.content || form.content === "<p><br></p>") {
      setNotice({ severity: "error", message: "Please fill in the title and content." });
      return;
    }

    setSubmitting(true);
    setNotice(null);

    try {
      const formData = new FormData();
      const title = form.title.trim();
      const slug = editingBlog?.slug || generateSlug(title);

      formData.append("title", title);
      formData.append("author", form.author || "Admin");
      formData.append("readTime", form.readTime || "5 min read");
      formData.append("excerpt", form.excerpt);
      formData.append("content", form.content);
      formData.append("slug", slug);

      if (form.image) {
        formData.append("image", form.image);
      }

      const response = editingBlog
        ? await blogAPI.update(editingBlog._id, formData)
        : await blogAPI.create(formData);
      if (response.data?.success === false) {
        setNotice({
          severity: "error",
          message: response.data.message || "Failed to save the blog.",
        });
        return;
      }

      resetForm();
      const items = await loadBlogs();
      if (!items) {
        setNotice({
          severity: "warning",
          message: "The blog was saved, but the blog list could not be refreshed. Reload the page to verify it.",
        });
        return;
      }

      const savedBlog = items.find((blog) =>
        editingBlog ? blog._id === editingBlog._id : blog.slug === slug
      );
      if (form.image && (!savedBlog?.coverImage || savedBlog.coverImage === editingBlog?.coverImage)) {
        setNotice({
          severity: "warning",
          message: "The blog was saved, but the new cover image is missing. Open Edit to retry the upload.",
        });
        return;
      }

      setNotice({ severity: "success", message: editingBlog ? "Blog updated." : "Blog published." });
    } catch (error) {
      console.error("Error saving blog:", error);
      setNotice({ severity: "error", message: uploadErrorMessage(error, "Failed to save the blog.") });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this blog?")) return;
    
    try {
      await blogAPI.delete(id);
      alert("Blog deleted successfully");
      await loadBlogs();
    } catch (error) {
      console.error("Error deleting blog:", error);
      alert("Failed to delete blog");
    }
  };

  return (
    <div style={{ padding: "30px", maxWidth: "900px", margin: "80px auto 40px auto" }}>
      
      {/* Back to Dashboard Button */}
      <div style={{ marginBottom: "20px" }}>
        <Link 
          to="/admin" 
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 20px",
            backgroundColor: "#6c757d",
            color: "white",
            textDecoration: "none",
            borderRadius: "6px",
            fontWeight: "500",
            transition: "background-color 0.3s"
          }}
          onMouseEnter={(e) => e.target.style.backgroundColor = "#5a6268"}
          onMouseLeave={(e) => e.target.style.backgroundColor = "#6c757d"}
        >
          ← Back to Dashboard
        </Link>
      </div>

      <h2 ref={formHeading} tabIndex={-1} style={{ marginBottom: "20px" }}>
        {editingBlog ? "Edit Blog" : "Blog Admin Panel"}
      </h2>

      {notice && <Alert severity={notice.severity} sx={{ mb: 2 }}>{notice.message}</Alert>}

      <form onSubmit={handleSubmit}>
        <fieldset disabled={submitting}>
          <input
            name="title"
            placeholder="Enter Blog Title *"
            value={form.title}
            onChange={handleChange}
            style={inputStyle}
            required
          />

          <input
            name="author"
            placeholder="Author Name (default: Admin)"
            value={form.author}
            onChange={handleChange}
            style={inputStyle}
          />

          <input
            name="readTime"
            placeholder="Read Time (default: 5 min read)"
            value={form.readTime}
            onChange={handleChange}
            style={inputStyle}
          />

          <textarea
            name="excerpt"
            placeholder="Short SEO Description (Meta Description)"
            value={form.excerpt}
            onChange={handleChange}
            style={{ ...inputStyle, height: "80px" }}
          />

          <label htmlFor="blog-cover-image" style={{ display: "block", fontWeight: 600 }}>
            {editingBlog?.coverImage ? "Replace cover image" : "Cover image"}
          </label>
          <input
            id="blog-cover-image"
            type="file"
            ref={imageInput}
            onChange={handleImage}
            style={{ marginBottom: "15px" }}
            accept="image/*"
          />
          {form.image && (
            <button
              type="button"
              onClick={() => {
                imageInput.current.value = "";
                setForm((current) => ({ ...current, image: null }));
              }}
            >
              Clear selection
            </button>
          )}
          {imageError && <Alert severity="error" sx={{ mb: 2 }}>{imageError}</Alert>}
          {coverPreview && (
            <img
              src={coverPreview}
              alt="Blog cover preview"
              style={{ display: "block", maxWidth: "100%", maxHeight: "180px", marginBottom: "15px" }}
            />
          )}

          <ReactQuill
            value={form.content}
            onChange={(content) => setForm((current) => ({ ...current, content }))}
            readOnly={submitting}
            modules={modules}
            formats={formats}
            style={{ marginBottom: "20px", height: "300px" }}
            placeholder="Write your blog content here..."
          />

          <button type="submit" style={buttonStyle} disabled={Boolean(imageError)}>
            {submitting ? "Saving..." : editingBlog ? "Save Changes" : "Publish Blog"}
          </button>
          {editingBlog && (
            <button
              type="button"
              style={{ marginLeft: "12px" }}
              onClick={() => {
                resetForm();
                setNotice(null);
              }}
            >
              Cancel
            </button>
          )}
        </fieldset>
      </form>

      <hr style={{ margin: "40px 0" }} />

      {/* BLOG LIST */}
      <h3>📚 Existing Blogs ({blogs.length})</h3>

      {loading ? (
        <p>Loading blogs...</p>
      ) : blogs.length === 0 ? (
        <p>No blogs found. Create your first blog above!</p>
      ) : (
        blogs.map((b) => (
          <div key={b._id} style={cardStyle}>
            <h4>{b.title}</h4>
            <p style={{ color: "#666", fontSize: "14px" }}>
              {b.author} • {new Date(b.createdAt).toLocaleDateString()} • {b.readTime}
            </p>
            {b.excerpt && <p style={{ color: "#888" }}>{b.excerpt.substring(0, 150)}...</p>}
            {b.coverImage && (
              <img 
                src={b.coverImage} 
                alt={b.title} 
                style={{ maxWidth: "100px", maxHeight: "60px", objectFit: "cover", marginTop: "10px" }}
              />
            )}
            <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
              <button
                onClick={() => handleEdit(b)}
                style={{ ...deleteBtn, background: "#1976d2" }}
                disabled={submitting}
              >
                Edit
              </button>
              <button onClick={() => handleDelete(b._id)} style={deleteBtn} disabled={submitting}>
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

// 🎨 STYLES
const inputStyle = {
  width: "100%",
  padding: "12px",
  marginBottom: "15px",
  border: "1px solid #ddd",
  borderRadius: "6px",
  fontSize: "14px",
};

const buttonStyle = {
  padding: "12px 20px",
  background: "#00adb5",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
  fontSize: "16px",
  fontWeight: "bold",
  marginTop: "70px",
};

const deleteBtn = {
  background: "red",
  color: "#fff",
  padding: "8px 12px",
  border: "none",
  borderRadius: "5px",
  cursor: "pointer",
};

const cardStyle = {
  border: "1px solid #eee",
  padding: "15px",
  marginTop: "10px",
  borderRadius: "6px",
  backgroundColor: "#fafafa",
};

// 🔥 REACT QUILL TOOLBAR
const modules = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ["bold", "italic", "underline"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["blockquote", "code-block"],
    ["link", "image"],
    ["clean"],
  ],
};

const formats = [
  "header",
  "bold",
  "italic",
  "underline",
  "list",
  "bullet",
  "blockquote",
  "code-block",
  "link",
  "image",
];

export default BlogAdmin;
