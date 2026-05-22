const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  content: {
    type: String,
    default: ''
  },
  path: {
    type: String,
    required: true // e.g. "/src/App.jsx"
  }
});

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  files: [fileSchema],
  folders: {
    type: [String],
    default: [] // e.g., ["/src", "/public"]
  },
  dependencies: {
    type: Map,
    of: String,
    default: {} // e.g., { "lodash": "^4.17.21" }
  },
  lastOpened: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Project', projectSchema);
