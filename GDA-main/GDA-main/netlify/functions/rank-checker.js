const fetch = require('node-fetch');

exports.handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: '',
    };
  }

  try {
    const { branche, bedrijfsnaam, stad } = JSON.parse(event.body || '{}');

    if (!branche || !bedrijfsnaam || !stad) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          error: 'Branche, bedrijfsnaam en stad zijn verplicht'
        }),
      };
    }

    const apiKey = process.env.SERP_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          error: 'SerpApi key niet geconfigureerd'
        }),
      };
    }

    const query = encodeURIComponent(`${branche} ${stad}`);
    const serpApiUrl = `https://serpapi.com/search.json?engine=google_local&q=${query}&api_key=${apiKey}`;

    const serpResponse = await fetch(serpApiUrl);

    if (!serpResponse.ok) {
      throw new Error(`SerpApi returned status ${serpResponse.status}`);
    }

    const data = await serpResponse.json();
    const localResults = data.local_results || [];

    let position = -1;
    let foundResult = null;

    for (let i = 0; i < localResults.length; i++) {
      const result = localResults[i];
      const title = (result.title || '').toLowerCase();
      const bedrijfsnaamLower = bedrijfsnaam.toLowerCase();

      if (title.includes(bedrijfsnaamLower)) {
        position = i + 1;
        foundResult = {
          title: result.title,
          rating: result.rating,
          reviews: result.reviews,
          address: result.address,
        };
        break;
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        position,
        found: position > 0,
        result: foundResult,
        totalResults: localResults.length,
      }),
    };
  } catch (error) {
    console.error('Error in rank-checker:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Er is een fout opgetreden bij het ophalen van de ranking',
        details: error.message,
      }),
    };
  }
};
