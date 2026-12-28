/**
 * Docker for All — Comprehensive Curriculum Assembler.
 * 3 Tracks · 24 Deep Lessons · Real-World Examples, Pro Tips & Do's/Don'ts.
 */
'use strict';

const beginner = require('./tracks/beginner');
const intermediate = require('./tracks/intermediate');
const advanced = require('./tracks/advanced');

const tracks = [beginner, intermediate, advanced];
const totalLessons = tracks.reduce((sum, tr) => sum + tr.lessons.length, 0);

module.exports = {
  meta: {
    name: 'Docker for All',
    tagline: 'Master containers from zero to production — anywhere, even offline.',
    totalTracks: tracks.length,
    totalLessons,
  },
  tracks,
};
