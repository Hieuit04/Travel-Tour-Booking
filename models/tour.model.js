const mongoose = require('mongoose');
const slug = require('mongoose-slug-updater'); 
mongoose.plugin(slug);

const schema = new mongoose.Schema({
  tourName: String,
  category: String,
  position: {
    type: Number,
    min: 1,
  },
  status: String,
  avatar: String,
  images: Array,
  priceAdult: Number,
  priceChildren: Number,
  newPriceAdult: Number,
  newPriceChildren: Number,
  stockAdult: Number,
  stockChildren: Number,
  location: Array,
  time: String,
  vihicle: String,
  departureDate: Date,
  information: String,
  schedule: Array,
  createdBy: String,
  updatedBy: String,
  slug: {
    type: String,
    slug: "tourName", 
    unique: true
  },
  deleted: {
    type: Boolean,
    default: false
  },
  deletedBy: String,
  deletedAt: Date
}, {
  timestamps: true
});

const Tour = mongoose.model('Tour', schema, 'tours');

module.exports = Tour;