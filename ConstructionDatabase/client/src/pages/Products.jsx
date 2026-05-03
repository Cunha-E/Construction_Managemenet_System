import React, { useEffect, useState } from 'react';
import axios from 'axios';
import PageLayout from '../components/PageLayout';
import '../style.css';
import { useNavigate } from 'react-router-dom';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAllProducts = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }
      try {
        const res = await axios.get("http://localhost:8800/products", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProducts(res.data);
      } catch (err) {
        console.log(err);
        navigate("/login");
      }
    };
    fetchAllProducts();
  }, [navigate]);

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this product?");
    if (confirmDelete) {
      try {
        const token = localStorage.getItem("token");
        await axios.delete(`http://localhost:8800/products/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProducts(products.filter(product => product.id !== id));
      } catch (err) {
        console.log(err);
      }
    }
  };

  const refreshProducts = async () => {
    const token = localStorage.getItem("token");
    const res = await axios.get("http://localhost:8800/products", {
      headers: { Authorization: `Bearer ${token}` },
    });
    setProducts(res.data);
  };

  const handleAmountChange = async (product, newAmount) => {
    if (newAmount < 0) return;
    const token = localStorage.getItem("token");
    try {
      await axios.put(`http://localhost:8800/products/${product.id}`, {
        productname: product.productname,
        productammount: newAmount
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      refreshProducts();
    } catch (err) {
      console.error("Error updating amount", err);
    }
  };

  return (
    <PageLayout>
      <div className="hub-main">
        <div className="header">
          <h1>Warehouse Inventory</h1>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button className="add-btn" onClick={() => setShowAddModal(true)}>
              Add New Product
            </button>
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
              style={{ padding: '5px', borderRadius: '5px', border: '1px solid #ccc' }}
            />
          </div>
        </div>

        <div className="products">
          <div className="grid-header">
            <div className="grid-item">Product Name</div>
            <div className="grid-item">Amount</div>
            <div className="grid-item">Actions</div>
          </div>

          {products
            .filter((product) =>
              product.productname.toLowerCase().includes(searchTerm.toLowerCase())
            )
            .map((product) => (
              <div className="grid-row" key={product.id}>
                <div className={`grid-item ${product.productammount === 0 ? 'low-stock' : ''}`}>
                  {product.productname}
                </div>
                <div className="grid-item">
                  <button
                    onClick={() => handleAmountChange(product, product.productammount - 1)}
                    disabled={product.productammount <= 0}
                    className="amount-btn"
                  >-</button>

                  <span className="amount-display">{product.productammount}</span>

                  <button
                    onClick={() => handleAmountChange(product, Number(product.productammount + 1))}
                    className="amount-btn"
                  >+</button>
                </div>
                <div className="grid-item action-buttons">
                  <button
                    className="update-btn"
                    onClick={() => {
                      setSelectedProduct(product);
                      setShowUpdateModal(true);
                    }}
                  >
                    Update
                  </button>
                  <button className="delete-btn" onClick={() => handleDelete(product.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
        </div>

        {showAddModal && (
          <Modal onClose={() => setShowAddModal(false)}>
            <AddForm
              onClose={() => setShowAddModal(false)}
              refreshProducts={refreshProducts}
            />
          </Modal>
        )}

        {showUpdateModal && selectedProduct && (
          <Modal onClose={() => setShowUpdateModal(false)}>
            <UpdateForm
              product={selectedProduct}
              onClose={() => setShowUpdateModal(false)}
              refreshProducts={refreshProducts}
            />
          </Modal>
        )}
      </div>
    </PageLayout>
  );
};

const Modal = ({ children }) => (
  <div className="modal">
    <div className="modal-content">
      {children}
    </div>
  </div>
);

const AddForm = ({ onClose, refreshProducts }) => {
  const [product, setProduct] = useState({ productname: "", productammount: "" });

  const handleChange = (e) => {
    setProduct((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleAdd = async (e) => {
    e.preventDefault();

    if (Number(product.productammount) < 0) {
      alert("Amount cannot be negative.");
      return;
    }

    const token = localStorage.getItem("token");
    try {
      await axios.post("http://localhost:8800/products", product, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await refreshProducts();
      onClose();
    } catch (err) {
      console.error("Error Adding The Product", err);
    }
  };

  return (
    <>
      <h2>Add New Product</h2>
      <div className="modal-form">
        <input
          type="text"
          placeholder="Product Name"
          name="productname"
          value={product.productname}
          onChange={handleChange}
        />
        <input
          type="number"
          placeholder="Product Amount"
          name="productammount"
          value={product.productammount}
          onChange={handleChange}
          min="0"
        />
        <div className="modal-buttons">
          <button onClick={handleAdd} className="add-btn">Add</button>
          <button onClick={onClose} className="close-btn">Close</button>
        </div>
      </div>
    </>
  );
};

const UpdateForm = ({ product, onClose, refreshProducts }) => {
  const [updatedProduct, setUpdatedProduct] = useState({
    productname: product.productname,
    productammount: product.productammount,
  });

  const handleChange = (e) => {
    setUpdatedProduct((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (Number(updatedProduct.productammount) < 0) {
      alert("Amount cannot be negative.");
      return;
    }

    const token = localStorage.getItem("token");
    try {
      await axios.put(`http://localhost:8800/products/${product.id}`, updatedProduct, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await refreshProducts();
      onClose();
    } catch (err) {
      console.error("Error Updating The Product", err);
    }
  };

  return (
    <>
      <h2>Update Product</h2>
      <div className="modal-form">
        <input
          type="text"
          placeholder="Product Name"
          name="productname"
          value={updatedProduct.productname}
          onChange={handleChange}
        />
        <input
          type="number"
          placeholder="Product Amount"
          name="productammount"
          value={updatedProduct.productammount}
          onChange={handleChange}
          min="0"
        />
        <div className="modal-buttons">
          <button onClick={handleUpdate} className="update-btn">Update</button>
          <button onClick={onClose} className="close-btn">Close</button>
        </div>
      </div>
    </>
  );
};

export default Products;
