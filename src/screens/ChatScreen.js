
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useHeaderHeight } from '@react-navigation/elements';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { useAuth } from '../contexts/AuthContext';
import { getMessages, sendMessage } from '../services/messagesService';
import { getProfilesByIds } from '../services/profileService';
import { supabase } from '../services/supabaseClient';


function TypingIndicator() {
  const [dots, setDots] = useState(1);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const interval = setInterval(() => {
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start();

      setDots((previous) => (previous % 3) + 1);
    }, 450);

    return () => {
      clearInterval(interval);
      opacity.stopAnimation();
    };
  }, [opacity]);

  return (
    <View style={styles.typingIndicator}>
      <Text style={styles.typingText}>Пише</Text>
      <Animated.Text
        style={[styles.typingText, { opacity }]}
      >
        {'.'.repeat(dots)}
      </Animated.Text>
    </View>
  );
}



export default function ChatScreen({ route }) {
  const { roomId, roomName } = route.params;
  const { session } = useAuth();
  const headerHeight = useHeaderHeight();

  const [messages, setMessages] = useState([]);
  const [avatars, setAvatars] = useState({});
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [typingUsers, setTypingUsers] = useState({});
  const [showTypingIndicator, setShowTypingIndicator] = useState(true);

  const listRef = useRef(null);
  const typingChannelRef = useRef(null);
  const typingConnectedRef = useRef(false);
  const lastTypingSentRef = useRef(0);

  // Зареждане на съобщенията от Supabase
  const loadMessages = useCallback(async () => {
    try {
      setError('');

      const data = await getMessages(roomId);
      setMessages(data);
    } catch (err) {
      setError(
        err.message || 'Грешка при зареждане на съобщенията.'
      );
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // Realtime за нови съобщения
  useEffect(() => {
    const channel = supabase
      .channel(`room-messages-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const newMessage = payload.new;

          setMessages((previous) => {
            const exists = previous.some(
              (message) => message.id === newMessage.id
            );

            if (exists) {
              return previous;
            }

            return [...previous, newMessage];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  // Realtime Broadcast за индикатора "Пише..."
  useEffect(() => {
    const channel = supabase
      .channel(`room-typing-${roomId}`)
      .on(
        'broadcast',
        { event: 'typing' },
        ({ payload }) => {
          if (
            !payload?.userId ||
            payload.userId === session?.user?.id
          ) {
            return;
          }

          setTypingUsers((previous) => {
            const next = { ...previous };

            if (payload.isTyping) {
              next[payload.userId] = Date.now();
            } else {
              delete next[payload.userId];
            }

            return next;
          });
        }
      )
      .subscribe((status) => {
        typingConnectedRef.current = status === 'SUBSCRIBED';
      });

    typingChannelRef.current = channel;
    setTypingUsers({});

    // Премахваме стари сигнали след 4 секунди
    const interval = setInterval(() => {
      setTypingUsers((previous) => {
        const now = Date.now();

        const next = Object.fromEntries(
          Object.entries(previous).filter(
            ([, time]) => now - time < 4000
          )
        );

        return Object.keys(next).length ===
          Object.keys(previous).length
          ? previous
          : next;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      typingConnectedRef.current = false;
      typingChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [roomId, session?.user?.id]);

  // Изпращане на сигнал дали пишем
  const broadcastTyping = (isTyping) => {
    if (
      !typingConnectedRef.current ||
      !session?.user?.id
    ) {
      return;
    }

    const now = Date.now();

    // Най-много един сигнал за писане в секунда
    if (
      isTyping &&
      now - lastTypingSentRef.current < 1000
    ) {
      return;
    }

    lastTypingSentRef.current = isTyping ? now : 0;

    typingChannelRef.current
      ?.send({
        type: 'broadcast',
        event: 'typing',
        payload: {
          userId: session.user.id,
          isTyping,
        },
      })
      .catch((error) => {
        console.log('Typing signal error:', error.message);
      });
  };

  const handleMessageChange = (text) => {
    setMessageText(text);
    broadcastTyping(text.trim().length > 0);
  };

  // Зареждане на профилните снимки
  useEffect(() => {
    let active = true;

    const loadAvatars = async () => {
      try {
        const userIds = [
          ...new Set(
            messages.map((message) => message.user_id)
          ),
        ];

        if (userIds.length === 0) {
          return;
        }

        const profiles = await getProfilesByIds(userIds);

        if (!active) {
          return;
        }

        const avatarMap = {};

        profiles.forEach((profile) => {
          avatarMap[profile.id] = profile.avatar_url;
        });

        setAvatars(avatarMap);
      } catch (err) {
        console.log('Avatar loading error:', err.message);
      }
    };

    loadAvatars();

    return () => {
      active = false;
    };
  }, [messages]);

  // Изпращане на съобщение
  const handleSend = async () => {
    const text = messageText.trim();

    if (!text || sending) {
      return;
    }

    try {
      setSending(true);

      const newMessage = await sendMessage(roomId, text);

      setMessages((previous) => {
        const exists = previous.some(
          (message) => message.id === newMessage.id
        );

        if (exists) {
          return previous;
        }

        return [...previous, newMessage];
      });

      setMessageText('');
      broadcastTyping(false);
    } catch (err) {
      Alert.alert(
        'Грешка',
        err.message || 'Съобщението не беше изпратено.'
      );
    } finally {
      setSending(false);
    }
  };

  // Визуализация на съобщение
  const renderMessage = ({ item }) => {
    const isMine = item.user_id === session?.user?.id;
    const avatarUrl = avatars[item.user_id];

    const avatar = (
      <View style={styles.messageAvatar}>
        {avatarUrl ? (
          <Image
            source={{ uri: avatarUrl }}
            style={styles.messageAvatarImage}
          />
        ) : (
          <Text style={styles.messageAvatarFallback}>
            👤
          </Text>
        )}
      </View>
    );

    return (
      <View
        style={[
          styles.messageRow,
          isMine
            ? styles.myMessageRow
            : styles.otherMessageRow,
        ]}
      >
        {!isMine && avatar}

        <View
          style={[
            styles.messageBubble,
            isMine
              ? styles.myMessage
              : styles.otherMessage,
          ]}
        >
          <Text
            style={[
              styles.messageContent,
              isMine && styles.myMessageText,
            ]}
          >
            {item.content}
          </Text>

          <Text
            style={[
              styles.messageTime,
              isMine && styles.myMessageTime,
            ]}
          >
            {new Date(item.created_at).toLocaleTimeString(
              'bg-BG',
              {
                hour: '2-digit',
                minute: '2-digit',
              }
            )}
          </Text>
        </View>

        {isMine && avatar}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      <Text style={styles.roomTitle}>{roomName}</Text>

<View style={styles.typingSettingRow}>
  <Text style={styles.typingSettingText}>
    Показвай кой пише
  </Text>

  <Switch
    value={showTypingIndicator}
    onValueChange={setShowTypingIndicator}
    trackColor={{
      false: '#cbd5e1',
      true: '#93c5fd',
    }}
    thumbColor={
      showTypingIndicator ? '#2563eb' : '#f1f5f9'
    }
    accessibilityLabel="Показвай кой пише"
  />
</View>


      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2563eb"
          style={styles.loader}
        />
      ) : (
        <FlatList
          inverted
          ref={listRef}
          data={[...messages].reverse()}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            listRef.current?.scrollToOffset({
              offset: 0,
              animated: false,
            });
          }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {error ||
                'Все още няма съобщения. Напиши първото!'}
            </Text>
          }
        />
      )}

 
{showTypingIndicator &&
  Object.keys(typingUsers).length > 0 && (
    <TypingIndicator />
  )}


      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={messageText}
          onChangeText={handleMessageChange}
          onBlur={() => broadcastTyping(false)}
          placeholder="Напиши съобщение..."
          multiline
          maxLength={1000}
          textAlignVertical="center"
        />

        <TouchableOpacity
          style={[
            styles.sendButton,
            (!messageText.trim() || sending) &&
              styles.disabledButton,
          ]}
          onPress={handleSend}
          disabled={!messageText.trim() || sending}
        >
          <Text style={styles.sendButtonText}>
            {sending ? '...' : 'Изпрати'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },

  roomTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0f172a',
    textAlign: 'center',
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },

  loader: {
    marginTop: 40,
  },

  messageList: {
    flex: 1,
  },

  messageListContent: {
    padding: 12,
  },

  messageBubble: {
    maxWidth: '76%',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },

  myMessage: {
    backgroundColor: '#2563eb',
    alignSelf: 'flex-end',
  },

  otherMessage: {
    backgroundColor: '#e2e8f0',
    alignSelf: 'flex-start',
  },

  messageContent: {
    fontSize: 15,
    color: '#0f172a',
  },

  myMessageText: {
    color: '#fff',
  },

  messageTime: {
    fontSize: 10,
    color: '#64748b',
    textAlign: 'right',
    marginTop: 4,
  },

  myMessageTime: {
    color: '#dbeafe',
  },

  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    marginTop: 30,
    fontSize: 15,
  },

 typingIndicator: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 14,
  paddingVertical: 4,
},

typingText: {
  color: '#64748b',
  fontSize: 13,
  fontStyle: 'italic',
},

  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },

  input: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    maxHeight: 90,
    color: '#0f172a',
    marginRight: 6,
  },

  sendButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 10,
  },

  sendButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },

  disabledButton: {
    opacity: 0.5,
  },

  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 8,
    gap: 7,
  },

  myMessageRow: {
    justifyContent: 'flex-end',
  },

  otherMessageRow: {
    justifyContent: 'flex-start',
  },

  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#dbeafe',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },

  messageAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },

  messageAvatarFallback: {
    fontSize: 17,
  },


typingSettingRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  backgroundColor: '#ffffff',
  paddingHorizontal: 14,
  paddingVertical: 3,
  borderBottomWidth: 1,
  borderBottomColor: '#e2e8f0',
},

typingSettingText: {
  fontSize: 13,
  color: '#475569',
},

});

