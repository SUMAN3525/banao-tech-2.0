const Project = require('../models/Project');

const defaultFiles = [
  {
    name: 'index.html',
    path: '/index.html',
    content: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>HTML/CSS/JS Sandbox</title>
    <link rel="stylesheet" href="/style.css" />
  </head>
  <body style="background-color: #0f172a; color: #f8fafc; font-family: sans-serif; padding: 20px;">
    <h1>HTML/CSS/JS Sandbox</h1>
    <p>Edit your code and see changes in real time!</p>
    <button id="btn">Click me</button>
    <script src="/script.js"></script>
  </body>
</html>`
  },
  {
    name: 'style.css',
    path: '/style.css',
    content: `body {
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}
button {
  background-color: #38bdf8;
  color: #0f172a;
  border: none;
  padding: 10px 20px;
  font-size: 1rem;
  font-weight: bold;
  border-radius: 6px;
  cursor: pointer;
}`
  },
  {
    name: 'script.js',
    path: '/script.js',
    content: `const button = document.getElementById('btn');
let count = 0;
button.addEventListener('click', () => {
  count++;
  button.textContent = \`Click count: \${count}\`;
});`
  }
];

const defaultFolders = [];

const defaultDeps = {};

// Get all projects for logged-in user
exports.getProjects = async (req, res) => {
  try {
    const projects = await Project.find({ owner: req.user.id })
      .select('title lastOpened createdAt updatedAt')
      .sort({ lastOpened: -1 });
    res.json(projects);
  } catch (err) {
    console.error('getProjects error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new project
exports.createProject = async (req, res) => {
  const { title } = req.body;
  try {
    if (!title) {
      return res.status(400).json({ message: 'Project title is required' });
    }

    const project = new Project({
      title,
      owner: req.user.id,
      files: defaultFiles,
      folders: defaultFolders,
      dependencies: defaultDeps
    });

    await project.save();
    res.status(201).json(project);
  } catch (err) {
    console.error('createProject error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get single project details
exports.getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Verify ownership
    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to access this project' });
    }

    // Update last opened
    project.lastOpened = Date.now();
    await project.save();

    res.json(project);
  } catch (err) {
    console.error('getProjectById error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update files/folders/dependencies
exports.updateProject = async (req, res) => {
  const { files, folders, dependencies, title } = req.body;
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Verify ownership
    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to modify this project' });
    }

    if (title) project.title = title;
    if (files) project.files = files;
    if (folders) project.folders = folders;
    if (dependencies) project.dependencies = dependencies;

    await project.save();
    res.json(project);
  } catch (err) {
    console.error('updateProject error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete project
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Verify ownership
    if (project.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this project' });
    }

    await Project.deleteOne({ _id: req.params.id });
    res.json({ message: 'Project deleted successfully' });
  } catch (err) {
    console.error('deleteProject error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
