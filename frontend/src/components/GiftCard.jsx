import React from 'react';

const GiftCard = ({ gift, onSave, isSaved }) => {
  return (
    <div className="gift-card">
      <div>
        <span className="gift-tag">✨ {gift.category || 'AI Pick'}</span>
        <h3>{gift.title}</h3>
        <p>{gift.description}</p>
      </div>

      <div className="gift-footer">
        <span className="gift-price">{gift.estimatedPrice}</span>
        {onSave && (
          <button
            className={`btn-save ${isSaved ? 'saved' : ''}`}
            onClick={() => onSave(gift)}
            disabled={isSaved}
          >
            {isSaved ? '💖 Saved' : '🤍 Save to Wishlist'}
          </button>
        )}
      </div>
    </div>
  );
};

export default GiftCard;