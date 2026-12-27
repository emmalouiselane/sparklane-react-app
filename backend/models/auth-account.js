const mongoose = require('mongoose');
const { HOME_BLOCKS, isValidHomeBlockOrder } = require('../lib/home-layout');

function isValidStoredToken(value) {
  return value === null ||
    (typeof value === 'object' && typeof value.iv === 'string' &&
      typeof value.authTag === 'string' && typeof value.value === 'string');
}

const AuthAccountSchema = new mongoose.Schema({
  googleId: { 
    type: String, 
    required: true, 
    unique: true, 
    index: true 
  },
  displayName: { 
    type: String, 
    required: true 
  },
  name: { 
    givenName: String, 
    familyName: String 
  },
  email: { 
    type: String, 
    required: true 
  },
  emails: [
    { 
      value: String, 
      verified: Boolean 
    }
  ],
  photos: [
    { 
      value: String 
    }
  ],
  accessToken: { 
    type: mongoose.Schema.Types.Mixed, 
    default: null 
  },
  refreshToken: { 
    type: mongoose.Schema.Types.Mixed, 
    default: null 
  },
  refreshTokenPrefix: { 
    type: String, 
    default: null, 
    index: true 
  },
  refreshTokenDoubleHash: { 
    type: String, 
    default: null, 
    index: true 
  },
  sessionVersion: { 
    type: Number, 
    default: 0 
  },
  googleSignInDisabled: { 
    type: Boolean, 
    default: false 
  },
  theme: { 
    type: String, 
    enum: ['dark', 'light', 'cherry-blossom', 'deep-lake', 'misty-lavender', 'desert-dusk', 'eucalyptus-wellness'],
    default: 'dark' 
  },
  weeklyIntention: { 
    type: String, 
    maxlength: 160, 
    default: '' 
  },
  modulePreferencesVersion: { 
    type: Number, 
    default: 0 
  },
  homeBlockOrder: {
    type: [{ type: String, enum: HOME_BLOCKS }],
    default: () => [...HOME_BLOCKS],
    validate: { validator: isValidHomeBlockOrder, message: 'Invalid homepage block order' }
  },
  enabledModules: {
    type: [{
      type: String,
      enum: ['home', 'my-week', 'wellness', 'side-quests', 'recurring-routines', 'monthly-budget', 'meal-planner', 'time-logs']
    }],
    default: undefined
  }
}, { timestamps: true });

AuthAccountSchema.path('accessToken').validate(isValidStoredToken, 'Invalid encrypted access token format');
AuthAccountSchema.path('refreshToken').validate(isValidStoredToken, 'Invalid encrypted refresh token format');

module.exports = mongoose.model('AuthAccount', AuthAccountSchema);

