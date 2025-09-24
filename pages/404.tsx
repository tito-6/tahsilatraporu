import React from 'react';
import {
  Box,
  Heading,
  Text,
  Button,
  VStack,
  Container,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  useColorModeValue,
} from '@chakra-ui/react';
import { FiHome, FiArrowLeft } from 'react-icons/fi';
import Link from 'next/link';
import { NextPage } from 'next';

const Custom404: NextPage = () => {
  const bgColor = useColorModeValue('gray.50', 'gray.900');

  return (
    <Box minH="100vh" bg={bgColor} py={10}>
      <Container maxW="md" centerContent>
        <VStack spacing={8} textAlign="center">
          <Alert
            status="warning"
            variant="subtle"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            textAlign="center"
            height="200px"
            borderRadius="lg"
          >
            <AlertIcon boxSize="40px" mr={0} />
            <AlertTitle mt={4} mb={1} fontSize="lg">
              Page Not Found!
            </AlertTitle>
            <AlertDescription maxWidth="sm">
              The page you're looking for doesn't exist or has been moved.
            </AlertDescription>
          </Alert>

          <VStack spacing={4}>
            <Heading as="h1" size="xl">
              404 - Page Not Found
            </Heading>
            <Text color="gray.500" maxW="md">
              Sorry, we couldn't find the page you're looking for. It might have been removed, renamed, or doesn't exist.
            </Text>
          </VStack>

          <VStack spacing={3}>
            <Button
              as={Link}
              href="/"
              colorScheme="blue"
              size="lg"
              leftIcon={<FiHome />}
            >
              Go to Dashboard
            </Button>
            <Button
              variant="outline"
              size="lg"
              leftIcon={<FiArrowLeft />}
              onClick={() => window.history.back()}
            >
              Go Back
            </Button>
          </VStack>

          <Text fontSize="sm" color="gray.400">
            If you think this is a mistake, please contact support.
          </Text>
        </VStack>
      </Container>
    </Box>
  );
};

export default Custom404;