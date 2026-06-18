/**
 * Utility to announce called patients using the Web Speech API
 */
export function announceToken(tokenNumber: string, patientName: string, roomName: string) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    return;
  }

  // Cancel any active speech to prevent long queue overlapping
  window.speechSynthesis.cancel();

  // Clean name slightly for better pronunciation if needed
  const cleanName = patientName.replace(/[^\w\s]/g, '');
  
  // Construct announcement message
  // Using a natural clinic phrasing
  const text = `Token number ${tokenNumber}, ${cleanName}, please proceed to ${roomName}.`;
  
  const utterance = new SpeechSynthesisUtterance(text);
  
  // Try to find a standard clear English voice (prefer Indian English if available for clinic context)
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice = voices.find(v => 
    v.lang.includes('en-IN') || 
    v.lang.includes('en-GB') || 
    v.lang.includes('en-US')
  );
  
  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }
  
  utterance.rate = 0.85; // Slightly slower for crisp intelligibility
  utterance.pitch = 1.0;
  utterance.volume = 1.0;
  
  window.speechSynthesis.speak(utterance);
}
