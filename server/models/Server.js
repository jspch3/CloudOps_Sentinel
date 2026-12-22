const mongoose = require('mongoose');

const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

/**
 * Server model representing a registered (simulated) cloud server node.
 */
const serverSchema = new mongoose.Schema(
  {
    serverId: {
      type: String,
      required: [true, 'Server ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: [true, 'Server name is required'],
      trim: true,
      maxlength: [80, 'Server name cannot exceed 80 characters'],
    },
    hostname: {
      type: String,
      required: [true, 'Hostname is required'],
      trim: true,
      lowercase: true,
    },
    ipAddress: {
      type: String,
      required: [true, 'IP address is required'],
      trim: true,
      match: [IPV4_REGEX, 'Please provide a valid IPv4 address'],
    },
    os: {
      type: String,
      required: [true, 'Operating system is required'],
      trim: true,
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
    region: {
      type: String,
      trim: true,
      default: 'ap-south-1',
    },
    instanceType: {
      type: String,
      enum: {
        values: ['t3.small', 't3.medium', 't3.large', 'm6i.xlarge'],
        message: 'Instance type must be t3.small, t3.medium, t3.large, or m6i.xlarge',
      },
      default: 't3.medium',
    },
    estimatedMonthlyCost: {
      type: Number,
      default: 0,
      min: [0, 'Estimated monthly cost cannot be negative'],
    },
    cpuUtilization: {
      type: Number,
      default: 0,
      min: [0, 'CPU utilization cannot be negative'],
      max: [100, 'CPU utilization cannot exceed 100'],
    },
    memoryUtilization: {
      type: Number,
      default: 0,
      min: [0, 'Memory utilization cannot be negative'],
      max: [100, 'Memory utilization cannot exceed 100'],
    },
    diskUtilization: {
      type: Number,
      default: 0,
      min: [0, 'Disk utilization cannot be negative'],
      max: [100, 'Disk utilization cannot exceed 100'],
    },
    status: {
      type: String,
      enum: {
        values: ['Healthy', 'Warning', 'Critical', 'Offline'],
        message: 'Status must be Healthy, Warning, Critical, or Offline',
      },
      default: 'Healthy',
      index: true,
    },
    availability: {
      type: Number,
      default: 99.9,
      min: 0,
      max: 100,
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
    lastCheckedAt: {
      type: Date,
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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

// Helpful index for search/filter queries
serverSchema.index({ environment: 1, status: 1 });

module.exports = mongoose.model('Server', serverSchema);
