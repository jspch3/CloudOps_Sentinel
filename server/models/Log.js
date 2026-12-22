const mongoose = require('mongoose');

/**
 * Log model storing centralized simulated application and infrastructure logs.
 */
const logSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
    },
    server: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Server',
      default: null,
      index: true,
    },
    serverName: {
      type: String,
      trim: true,
      default: 'Global',
    },
    appName: {
      type: String,
      required: [true, 'Application name is required'],
      trim: true,
      maxlength: [100, 'Application name cannot exceed 100 characters'],
    },
    level: {
      type: String,
      required: [true, 'Log level is required'],
      enum: {
        values: ['INFO', 'WARNING', 'ERROR', 'DEBUG'],
        message: 'Log level must be INFO, WARNING, ERROR, or DEBUG',
      },
      default: 'INFO',
      index: true,
    },
    message: {
      type: String,
      required: [true, 'Log message is required'],
      trim: true,
      maxlength: [1000, 'Log message cannot exceed 1000 characters'],
    },
    source: {
      type: String,
      enum: ['Monitoring', 'Deployment', 'Incident', 'Application', 'System'],
      default: 'Application',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
  },
  {
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

logSchema.index({ level: 1, timestamp: -1 });
logSchema.index({ message: 'text', appName: 'text' });

// Optional TTL retention index for automatic log rotation
const logRetentionDays = Number(process.env.LOG_RETENTION_DAYS) || 30;
if (logRetentionDays > 0) {
  logSchema.index({ timestamp: 1 }, { expireAfterSeconds: logRetentionDays * 86400 });
}

module.exports = mongoose.model('Log', logSchema);
