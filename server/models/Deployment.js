const mongoose = require('mongoose');

/**
 * Deployment model representing simulated CI/CD deployment runs.
 * No real CI/CD pipeline or cloud provisioning is executed.
 */
const deploymentSchema = new mongoose.Schema(
  {
    deploymentId: {
      type: String,
      required: [true, 'Deployment ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    appName: {
      type: String,
      required: [true, 'Application name is required'],
      trim: true,
      maxlength: [100, 'Application name cannot exceed 100 characters'],
    },
    environment: {
      type: String,
      required: [true, 'Environment is required'],
      enum: {
        values: ['Development', 'Testing', 'Production'],
        message: 'Environment must be Development, Testing, or Production',
      },
      index: true,
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
    },
    branch: {
      type: String,
      required: [true, 'Branch name is required'],
      trim: true,
      default: 'main',
    },
    commitId: {
      type: String,
      required: [true, 'Commit ID is required'],
      trim: true,
      minlength: [6, 'Commit ID should be at least 6 characters'],
      maxlength: [40, 'Commit ID cannot exceed 40 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ['Pending', 'Running', 'Successful', 'Failed'],
        message: 'Status must be Pending, Running, Successful, or Failed',
      },
      default: 'Pending',
      index: true,
    },
    targetServer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Server',
      default: null,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    initiatedByName: {
      type: String,
      trim: true,
      default: 'System',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    logs: [
      {
        timestamp: { type: Date, default: Date.now },
        step: { type: String, required: true },
        message: { type: String, required: true },
      },
    ],
    isSimulated: {
      type: Boolean,
      default: true,
    },
    startTime: {
      type: Date,
      default: Date.now,
    },
    completionTime: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

deploymentSchema.index({ environment: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Deployment', deploymentSchema);
